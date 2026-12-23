#!/usr/bin/env bash
set -Eeuo pipefail

MONGO_DB_PATH="${MONGO_DB_PATH:-/tmp/searchhub-mongo}"
MONGODB_URI="${MONGODB_URI:-mongodb://127.0.0.1:27017/searchhub_catalog}"
export MONGODB_URI

mkdir -p "$MONGO_DB_PATH"

echo "Starting local MongoDB for the read-only product search demo..."
mongod \
  --dbpath "$MONGO_DB_PATH" \
  --bind_ip 127.0.0.1 \
  --port 27017 \
  --wiredTigerCacheSizeGB 0.25 &
MONGO_PID=$!

APP_PID=""

cleanup() {
  if [[ -n "$APP_PID" ]]; then
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
  kill "$MONGO_PID" 2>/dev/null || true
  wait "$MONGO_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

ready=false
for attempt in $(seq 1 60); do
  if mongosh "$MONGODB_URI" --quiet --eval 'db.adminCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
    ready=true
    break
  fi

  if ! kill -0 "$MONGO_PID" 2>/dev/null; then
    echo "MongoDB stopped before it became ready." >&2
    exit 1
  fi

  sleep 1
done

if [[ "$ready" != true ]]; then
  echo "MongoDB did not become ready within 60 seconds." >&2
  exit 1
fi

product_count="$(mongosh "$MONGODB_URI" --quiet --eval 'db.products.countDocuments({})')"
if [[ "$product_count" == "0" ]]; then
  echo "Loading the 50,007-record assignment dataset..."
  mongosh "$MONGODB_URI" --quiet --file /app/seed-local-50000.js
else
  echo "Using the existing product catalog ($product_count records)."
fi

echo "Starting the Spring Boot product search API..."
java -jar /app/catalog-api.jar &
APP_PID=$!

wait "$APP_PID"
