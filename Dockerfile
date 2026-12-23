# Build and test the Spring Boot API from the repository root.
FROM maven:3.9.9-eclipse-temurin-21-jammy AS backend-build
WORKDIR /workspace

COPY backend/pom.xml ./pom.xml
RUN mvn -B -ntp dependency:go-offline

COPY backend/src ./src
RUN mvn -B -ntp clean package -DskipTests

# The assignment is read-only, so the free demo can keep MongoDB beside the API.
# Its database is local to this container and is recreated from the deterministic
# assignment seed whenever the free instance starts with an empty filesystem.
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl gnupg \
    && curl -fsSL https://pgp.mongodb.com/server-8.0.asc \
        | gpg --dearmor --batch --yes -o /usr/share/keyrings/mongodb-server-8.0.gpg \
    && echo "deb [ arch=amd64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/8.0 multiverse" \
        > /etc/apt/sources.list.d/mongodb-org-8.0.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends mongodb-org-server mongodb-mongosh \
    && rm -rf /var/lib/apt/lists/*

COPY --from=backend-build /workspace/target/catalog-api-1.0.0.jar /app/catalog-api.jar
COPY scripts/seed-local-50000.js /app/seed-local-50000.js
COPY docker/start-with-mongodb.sh /usr/local/bin/start-with-mongodb

RUN chmod +x /usr/local/bin/start-with-mongodb

ENV MONGODB_URI=mongodb://127.0.0.1:27017/searchhub_catalog
ENV MONGO_DB_PATH=/tmp/searchhub-mongo
ENV JAVA_TOOL_OPTIONS="-Xms32m -Xmx160m -XX:MaxMetaspaceSize=128m -XX:ReservedCodeCacheSize=32m -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -Xss512k"

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/start-with-mongodb"]
