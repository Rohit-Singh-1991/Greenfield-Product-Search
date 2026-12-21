# SearchHub — Product Catalog Search

A full-stack catalog search application using React, Bootstrap, Java 21, Spring Boot and MongoDB.

The scope is limited to product search. Login, administration and deployment are intentionally excluded.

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

The controller handles HTTP parameters, the service validates the search criteria and creates response metadata, and the repository performs filtering, exact counting, sorting and pagination in MongoDB.

## API

```http
GET /api/products/search?q=alpha&category=TOOLS&page=0&size=2
```

| Parameter | Default | Rules |
|---|---:|---|
| q | empty | Trimmed and lowercased with Locale.ROOT; literal prefix; max 80 characters |
| category | empty | Exact enum: TOOLS, OFFICE or ELECTRONICS |
| page | 0 | Zero-based, 0 or greater |
| size | 20 | 1–100 |

Only active products are returned. Sort order is `nameKey ASC, _id ASC`, giving a stable order when names repeat. MongoDB applies skip/limit, and total is counted before pagination.

Example response:

```json
{
  "items": [
    { "id": "FIX-001", "name": "Alpha Drill", "category": "TOOLS", "priceCents": 10000 }
  ],
  "page": 0,
  "size": 2,
  "total": 3,
  "totalPages": 2
}
```

Invalid parameters return HTTP 400 with a JSON error message.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 20+
- Docker Compose (or MongoDB 7 running locally)

## Run locally

Start MongoDB:

```bash
docker compose up -d mongo
```

For a quick local smoke test, load the small deterministic sample catalog:

```bash
mongosh "mongodb://localhost:27017/searchhub_catalog" scripts/seed-sample.js
```

This sample is only for manual UI/API checks. The assignment's 50,007-record fixture is not stored in this repository; use the supplied fixture for acceptance and performance checks when it is available.

Start the API:

```bash
cd backend
mvn spring-boot:run
```

Start the UI in another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL (normally http://localhost:5173). Vite proxies API calls to Spring Boot on port 8080.

For exact assignment acceptance and performance checks, import the supplied deterministic 50,007-product fixture into the `products` collection of `searchhub_catalog`. The application does not generate substitute fixture data. The small sample script above is sufficient for the manual smoke-test checklist.

## Manual test checklist

1. Start MongoDB and load the sample script above.
2. Start the API and confirm `GET /api/products/search` returns active products.
3. Search for `alpha` and confirm matching names begin with the prefix, regardless of input case.
4. Search for `A+B` and `.*`; each must be treated as literal text, not as regex syntax.
5. Select TOOLS, OFFICE and ELECTRONICS and confirm category filtering.
6. Confirm inactive sample records are never returned.
7. Request page 0 and page 1 with size 2; verify stable name ordering and exact totals.
8. Try a page below zero, size 0 and size 101; each should return HTTP 400. A large non-negative page should return an empty page with the exact total, not a validation error.
9. Clear the search and category and confirm all active products are returned.
10. Stop the API and verify the UI displays a readable request error.

## Tests

Backend:

```bash
cd backend
mvn test
```

Frontend:

```bash
cd frontend
npm install
npm test
npm run build
```

## Indexes and performance

The product document declares compound indexes for the two supported query shapes:

- `active, nameKey, _id` for broad and name-prefix queries.
- `active, category, nameKey, _id` when a category filter is present.

Check index selection with MongoDB `explain("executionStats")` using the full fixture dataset. Record actual hardware, seed size, p50, p95, max latency, and keys/documents examined. No benchmark result is claimed by this README because it must come from a real run.

## Understanding the code

If you are more familiar with Java than React, start with [the simple code walkthrough](docs/simple-code-walkthrough.md). It explains the request flow, maps React terms to familiar Java concepts, and includes a short explanation you can use in a code review. Use the [manual testing checklist](docs/manual-testing-checklist.md) to verify the sample catalog in the browser and through the API.

## Implementation notes

- Search input is normalized using Locale.ROOT; the stored normalized `nameKey` is used for prefix matching.
- Regex metacharacters in the input are escaped so values such as `.*` and `A+B` are treated literally.
- Exact count is retained because it is part of the required response contract.
- The UI debounces typing by 300 ms and aborts obsolete requests.
- Prices are stored in integer cents and formatted as USD in the browser.

## AI assistance and verification

AI assistance was used to help draft project structure and test cases. Review the implementation and run the commands above locally before submission. Record the actual versions and outputs from the machine used for verification. Do not report a test or performance result unless it was run and observed.