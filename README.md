# SearchHub — Product Catalog Search

A full-stack catalog search application using React, Bootstrap, Java 21, Spring Boot and MongoDB.

**Agreed scope:** product search only. Login/authentication, admin visibility management and cloud deployment are intentionally excluded. This local review application should not be exposed publicly without appropriate access controls.

## Architecture

```text
React + Bootstrap (Vite)
        |
        | GET /api/products/search
        v
Spring Boot REST API
  Controller -> Service -> MongoDB repository
        |
        v
MongoDB (products collection)
```

The controller handles HTTP parameters, the service validates criteria and builds response metadata, and the repository performs filtering, exact counting, sorting and pagination in MongoDB.

## Repository access for client review

This repository is currently public, so the reviewer can open the source and clone it without a GitHub invitation. Share this repository URL:

https://github.com/Rohit-Singh-1991/Greenfield-Product-Search

Clone the default `main` branch:

```bash
git clone https://github.com/Rohit-Singh-1991/Greenfield-Product-Search.git
cd Greenfield-Product-Search
```

The complete product-search implementation and the page-validation fix are merged into `main`. Do not use the older `feature/product-search` branch for a fresh review.

Because the repository is public, anyone with the URL can view its source. Do not commit credentials, private customer data, or production secrets.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 20.19+ (includes npm; required by the current Vite/jsdom toolchain)
- Docker Desktop with Docker Compose v2

No hosted services, external API keys, or paid services are required for the local review setup.

## Run locally

From the repository root, start MongoDB:

```bash
docker compose up -d mongo
```

### Full assignment dataset (recommended for acceptance checks)

**Destructive:** `scripts/seed-local-50000.js` replaces all documents in the local `searchhub_catalog.products` collection. Run it only against a disposable assignment database. It creates 50,000 generated rows plus seven deterministic `FIX-*` fixtures.

Bash:

```bash
docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts/seed-local-50000.js
```

Windows PowerShell (run from the repository root; `cmd.exe` handles the file-input redirection):

```powershell
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\seed-local-50000.js"
```

Verify the result is exactly 50,007 documents:

```powershell
docker exec searchhub-mongo mongosh searchhub_catalog --quiet --eval "printjson({total:db.products.countDocuments(),generated:db.products.countDocuments({_id:/^LOAD-/}),fixtures:db.products.countDocuments({_id:/^FIX-/})})"
```

Expected: `total: 50007`, `generated: 50000`, `fixtures: 7`.

### Optional small smoke-test dataset

For a quick UI check, use the sample seed. It only inserts SAMPLE rows and does not delete or replace other records.

Windows PowerShell:

```powershell
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\seed-sample.js"
```

Bash:

```bash
docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts/seed-sample.js
```

These SAMPLE rows are not the assignment fixtures and must not be used as evidence for the 50,007-document acceptance or performance checks.

### Start the backend

In a new terminal:

```powershell
cd backend
mvn spring-boot:run
```

API base URL: http://localhost:8080

### Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies relative `/api` requests to Spring Boot on port 8080. Keep MongoDB and the backend running while using the frontend.

## API

```http
GET /api/products/search?q=alpha&category=TOOLS&page=0&size=2
```

| Parameter | Default | Rules |
|---|---:|---|
| q | empty | Trimmed and lowercased with Locale.ROOT; literal prefix; max 80 characters after trim |
| category | empty | Exact enum: TOOLS, OFFICE or ELECTRONICS |
| page | 0 | Zero-based integer, 0–1000 |
| size | 20 | Integer 1–100 |

Only active products are returned. Sort order is `nameKey ASC, _id ASC`, giving a stable order when names repeat. MongoDB applies skip/limit, and total is counted before pagination. Response items contain only public product fields. Invalid parameters return HTTP 400 with a JSON error message.

## Tests

Backend:

```powershell
cd backend
mvn test
```

Frontend unit tests and production build:

```powershell
cd frontend
npm install
npm test
npm run build
```

Full-fixture API acceptance (run after loading the 50,007-row seed and starting Spring Boot on port 8080):

```powershell
node .\\scripts\\acceptance-check.mjs
```

The script reports nine deterministic checks and exits non-zero if any check fails. It verifies fixture identity, active-only filtering, literal matching, category filtering, stable pagination, invalid-input responses and empty-result metadata. The CI run performs this check against a fresh, isolated MongoDB database.

Browser acceptance tests (Chromium) require MongoDB, the sample data and the Spring Boot API to be running. Start these in separate terminals first:

```powershell
docker compose up -d mongo
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\\seed-sample.js"
cd backend
mvn spring-boot:run
```

Then run the browser suite from another terminal:

```powershell
cd frontend
npm install
npx playwright install chromium
npm run test:e2e
```

The Playwright suite combines deterministic UI tests (mocked responses for loading/error/race conditions) with live end-to-end integration tests through Vite, Spring Boot and MongoDB. The live tests cover real active-only search, category filters, literal metacharacters, pagination and HTTP 400 validation.

GitHub Actions runs backend tests, dependency security audit, frontend unit tests/build, browser UI and live API integration tests, and a full-seed MongoDB job that runs all nine deterministic API acceptance checks, a 60-request benchmark and MongoDB execution-plan capture. The performance job stores acceptance, benchmark and explain-plan output as a downloadable workflow artifact.

## Indexes and performance

The product document declares compound indexes for the supported query shapes:

- `active, nameKey, _id` for broad and name-prefix queries.
- `active, category, nameKey, _id` when category is present.

The `scripts/benchmark-search.mjs` runner sends 10 warm-up requests followed by 60 measured broad searches, and records p50/p95/max latency plus host CPU, RAM and OS details. After loading the full 50,007-row seed and starting the API, capture both reports:

```powershell
New-Item -ItemType Directory -Force .\artifacts | Out-Null
$env:BENCHMARK_OUTPUT = "artifacts\search-benchmark.json"
node .\scripts\benchmark-search.mjs
Remove-Item Env:BENCHMARK_OUTPUT

cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog --quiet < scripts\explain-search.mongosh.js > artifacts\mongodb-explain.json"
```

The explain script verifies the exact seed count and records MongoDB version, available indexes, winning plans, keys/documents examined and execution times for broad, literal-prefix and category-prefix queries. The current search plans use the declared compound indexes. The <=200 ms p95 target is diagnostic, not hardware-independent.

GitHub Actions performs the same full-seed benchmark and explain capture in its `performance-evidence` job. Download the `searchhub-performance-evidence` artifact from the latest successful workflow run. The recorded run, results and query-plan summary are documented in [performance evidence](docs/performance-evidence.md). CI runner results are repeatable evidence, but should not be presented as workstation measurements.

## Review notes

- Search text is normalized with Locale.ROOT, and literal regex characters are escaped.
- MongoDB does the filter, exact count, sort, skip and limit; the application does not fetch all products for in-memory filtering.
- UI input debounce is 300 ms. Obsolete requests are aborted and stale results ignored.
- Prices are stored in integer cents and displayed as USD.
- Login, admin portal and deployment are excluded by agreed scope; this is not a production-secured public service.
- Read [the code walkthrough](docs/simple-code-walkthrough.md), [architecture decisions](docs/architecture-decisions.md), and [manual testing checklist](docs/manual-testing-checklist.md).

## AI assistance and verification

AI assistance was used during implementation. The code, tests and decisions should be reviewed and explained by the submitting engineer. Do not claim a local/manual/performance test unless its result was actually observed; use the CI run and recorded benchmark output as evidence.
