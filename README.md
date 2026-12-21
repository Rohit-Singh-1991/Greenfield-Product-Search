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

## Private repository access for a reviewer

The repository may remain private. A reviewer needs their own GitHub account and must be invited before cloning:

1. Open repository **Settings → Collaborators** (or **Collaborators and teams**) and invite the client's GitHub username or email.
2. The client accepts the invitation while signed in to GitHub.
3. They clone with HTTPS or SSH. HTTPS authentication is handled by Git Credential Manager/browser sign-in; SSH requires their public key to be added to their GitHub account.
4. Never share your GitHub password or put a token in the clone URL or README.

Clone the review branch (the assignment implementation is currently on `feature/product-search`):

```bash
git clone --branch feature/product-search --single-branch https://github.com/Rohit-Singh-1991/Greenfield-Product-Search.git
cd Greenfield-Product-Search
```

**Important:** cloning without `--branch feature/product-search` checks out the repository default branch. The review branch must be used until its PR is merged or it is made the default branch.

If client GitHub access is not possible, send an approved source ZIP or transfer the repository to a client-owned GitHub organization. Do not make a private repository public just to avoid access setup.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 20+ (includes npm)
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

Frontend:

```powershell
cd frontend
npm install
npm test
npm run build
```

GitHub Actions runs backend tests, frontend tests and the frontend production build on pushes to the review branch and pull requests to main. Check the latest workflow result before treating a change as verified.

## Indexes and performance

The product document declares compound indexes for the supported query shapes:

- `active, nameKey, _id` for broad and name-prefix queries.
- `active, category, nameKey, _id` when category is present.

Run MongoDB `explain("executionStats")` on the full dataset and record the machine (CPU/RAM/OS), MongoDB version, seed count, p50, p95, max latency, and keys/documents examined. The optional `scripts/benchmark-search.mjs` sends 10 warm-up requests followed by 60 measured broad searches by default. It reports latency only; pair it with MongoDB explain evidence and hardware details. The <=200 ms p95 target is diagnostic, not hardware-independent.

Run the benchmark from the repository root after starting the API and loading the full dataset:

```powershell
node .\scripts\benchmark-search.mjs
```

## Review notes

- Search text is normalized with Locale.ROOT, and literal regex characters are escaped.
- MongoDB does the filter, exact count, sort, skip and limit; the application does not fetch all products for in-memory filtering.
- UI input debounce is 300 ms. Obsolete requests are aborted and stale results ignored.
- Prices are stored in integer cents and displayed as USD.
- Login, admin portal and deployment are excluded by agreed scope; this is not a production-secured public service.
- Read [the code walkthrough](docs/simple-code-walkthrough.md), [architecture decisions](docs/architecture-decisions.md), and [manual testing checklist](docs/manual-testing-checklist.md).

## AI assistance and verification

AI assistance was used during implementation. The code, tests and decisions should be reviewed and explained by the submitting engineer. Do not claim a local/manual/performance test unless its result was actually observed; use the CI run and recorded benchmark output as evidence.
