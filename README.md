# SearchHub — Product Catalog Search

A focused product-catalog search application built with React, Bootstrap, Java 21, Spring Boot and MongoDB.

**Assignment scope:** product search only. The application does not add login, authentication, admin screens or product-management workflows.

## Live demo

- **Application:** https://greenfield-product-search.vercel.app
- **Source code:** https://github.com/Rohit-Singh-1991/Greenfield-Product-Search

The frontend is deployed on Vercel. The Spring Boot API is deployed on Render. To keep the reviewer demo free and self-contained, the Render Docker container runs MongoDB beside the API and loads the existing deterministic assignment seed when the database is empty. No external database account, API key or paid service is required.

The live dataset contains 50,000 generated products and seven deterministic `FIX-*` fixtures (50,007 records total). The search API does not expose write operations; the data is only used for the assignment's search scenarios.

**Free-hosting note:** Render's free web services may sleep after inactivity and lose local files on restart. The first request after sleep can take about a minute while the service starts and rebuilds the seeded catalog. This is suitable for a review/demo environment, not a durable production database.

## How the code is organized

For a guided explanation of the request flow, design choices and likely interview questions, see [docs/INTERVIEW_WALKTHROUGH.md](docs/INTERVIEW_WALKTHROUGH.md). It follows one search request from the React page through Spring Boot to MongoDB.

### Request flow

```text
React page
  ├── SearchFilters / Pagination / ProductTable
  └── useProductSearch
        └── productService
              GET /api/products/search
                    |
                    v
             ProductSearchController
                    |
                    v
             ProductSearchService
                    |
                    v
             ProductSearchCriteria
                    |
                    v
          MongoProductSearchRepository
                    |
                    v
              MongoDB products
```

- **React page:** owns the query, category and current page. It resets pagination when a filter changes.
- **Search hook:** debounces typing and cancels obsolete requests so stale responses do not overwrite newer results.
- **API service:** builds query parameters and turns HTTP errors into readable messages.
- **Controller:** maps HTTP parameters to the search service and rejects invalid page/size values with HTTP 400 before database work.
- **Criteria:** trims and lowercases the query, parses the category and enforces the search contract.
- **Service:** coordinates the search and calculates page metadata while mapping database documents to public response records.
- **Mongo repository:** builds the active/category/prefix predicate, counts matching documents, then fetches only the requested sorted page.

### MongoDB search design

- `nameKey` stores a lowercase normalized product name. Prefix search can therefore use the same representation as the incoming query.
- User text is treated as literal prefix input, not as a regular-expression pattern.
- Only active products are returned.
- Sorting by `nameKey` and then `_id` provides stable pagination when multiple products have the same name.
- MongoDB performs the filtering, exact count, sorting and page retrieval; the browser never downloads the full catalog.
- Compound indexes cover the general active/name and active/category/name search shapes.

## Run locally

### Prerequisites

- Java 21
- Maven 3.9+
- Node.js 20.19+ and npm
- Docker Desktop with Docker Compose v2

### 1. Start MongoDB

From the repository root:

```bash
docker compose up -d mongo
```

### 2. Load the assignment dataset

This script intentionally replaces the local `searchhub_catalog.products` collection. Run it only against the disposable assignment database.

Windows PowerShell:

```powershell
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\seed-local-50000.js"
```

Bash:

```bash
docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts/seed-local-50000.js
```

The script inserts 50,000 generated products and seven fixtures, for 50,007 records.

### 3. Start the backend

In a new terminal:

```powershell
cd backend
mvn spring-boot:run
```

The API listens on http://localhost:8080.

### 4. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` requests to the local Spring Boot API.

## API contract

```http
GET /api/products/search?q=alpha&category=TOOLS&page=0&size=2
```

| Parameter | Default | Validation |
|---|---:|---|
| `q` | Empty | Trimmed and lowercased; literal prefix; maximum 80 characters |
| `category` | Empty | `TOOLS`, `OFFICE` or `ELECTRONICS` |
| `page` | 0 | Zero-based integer from 0 to 1000 |
| `size` | 20 | Integer from 1 to 100 |

The response contains `items`, `page`, `size`, exact `total` and `totalPages`. Invalid values return HTTP 400 with a JSON error body.

## Run the tests

Backend unit, MVC and Mongo repository tests (MongoDB must be running):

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

The full API acceptance suite checks fixture identity, active-only filtering, literal matching, category filtering, stable pagination, invalid parameters and empty-result metadata. Run it after loading the full dataset and starting the backend:

```powershell
node .\scripts\acceptance-check.mjs
```

Browser integration tests require MongoDB, the sample seed and Spring Boot to be running. Install Chromium once, then run:

```powershell
cd frontend
npx playwright install chromium
npm run test:e2e
```

Performance and query-plan scripts:

- `scripts/benchmark-search.mjs` records request latency.
- `scripts/explain-search.mongosh.js` inspects MongoDB query plans.

## Deployment configuration

The root `Dockerfile` packages the Spring Boot API, installs MongoDB Community Server and MongoDB Shell, and packages the existing 50,007-row seed. Backend tests run separately in GitHub Actions against a MongoDB service, matching the repository's integration-test setup. `docker/start-with-mongodb.sh` starts MongoDB, seeds an empty database, then launches Spring Boot.

For the Vercel frontend, set:

- `VITE_API_BASE_URL=https://greenfield-searchhub-api.onrender.com`

For the Render API service, set:

- `FRONTEND_ORIGIN=https://greenfield-product-search.vercel.app`

The local Vite proxy remains unchanged, so local setup still uses the same two-terminal workflow.
