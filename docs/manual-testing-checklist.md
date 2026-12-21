# Manual testing checklist

Use this checklist after starting MongoDB, loading the optional sample data, and starting the API and React app.

## Start the application

From the repository root:

```powershell
docker compose up -d mongo
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\seed-sample.js"
```

Terminal 1:

```powershell
cd backend
mvn spring-boot:run
```

Terminal 2:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

The seed script is safe to run more than once: it checks for existing SAMPLE records before inserting. It does not delete or replace other records. For a clean reset of only the sample rows, run this in mongosh:

```javascript
db.products.deleteMany({ _id: /^SAMPLE-/ });
```

Then run the seed command again.

## Search checks

| # | Action | Expected result |
|---|---|---|
| 1 | Clear the search box and select All categories | 10 active sample products are returned; inactive SAMPLE-006 is hidden |
| 2 | Search for alpha | Six active products whose names begin with Alpha are returned |
| 3 | Search for alpha and choose Tools | SAMPLE-001 and SAMPLE-002 are returned |
| 4 | Search for alpha and choose Office | SAMPLE-004 and SAMPLE-005 are returned |
| 5 | Search for A+B (enter the plus sign literally) | Only SAMPLE-010 is returned |
| 6 | Search for AB | Only SAMPLE-011 is returned |
| 7 | Search for a name that does not exist | The No products found message appears |
| 8 | Choose a category, then press Clear filters | Search text and category are cleared and page resets to the first page |

## Pagination checks

1. Search for alpha and set size=2 in the API request (the UI uses the default size of 20).
2. Call page=0, then page=1, then page=2.
3. The API should return two, two and two items respectively.
4. Every response should report total=6 and totalPages=3.
5. The IDs should not repeat between pages.
6. Request page=3. The items array should be empty while total remains 6.

Example API requests:

```http
GET http://localhost:8080/api/products/search?q=alpha&page=0&size=2
GET http://localhost:8080/api/products/search?q=alpha&page=1&size=2
GET http://localhost:8080/api/products/search?q=alpha&page=2&size=2
GET http://localhost:8080/api/products/search?q=alpha&page=3&size=2
```

## Validation checks

| Request | Expected result |
|---|---|
| size=0 | HTTP 400 |
| size=101 | HTTP 400 |
| category=FOOD | HTTP 400 |
| q containing more than 80 characters | HTTP 400 |
| page=-1 | HTTP 400 |
| page=1001 | HTTP 400 |
| size=abc | HTTP 400 |

## Browser checks

- Resize the browser to mobile width. Search controls should stack without horizontal overflow.
- Type a search and quickly replace it. The final results should match the latest text.
- While results load, the loading state should be visible.
- Confirm the browser console has no uncaught React errors.
- Confirm the Network tab shows one debounced search request after typing pauses, not one request for every keystroke.

## Dataset and performance note

These tests use the small sample dataset only. They verify the search behavior and UI wiring, not the assignment's 50,007-record performance requirement. Import the clean assignment fixture separately and record real latency and MongoDB explain statistics before making performance claims.


## Automated browser checks

The live browser tests require MongoDB with the sample data and the Spring Boot API running. From the repository root:

```powershell
docker compose up -d mongo
cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog < scripts\seed-sample.js"
```

Start the backend in a separate terminal:

```powershell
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

Playwright starts Vite itself on port 4173. The suite combines deterministic route-stub tests for mobile layout, pagination, rapid typing/stale responses, empty results and API errors with live Spring Boot/MongoDB journeys for active-only search, category filtering, literal metacharacters, pagination and invalid HTTP parameters.

## Full-dataset performance evidence

For a performance run, use a disposable assignment database only. Load the 50,007-row seed, start the backend, then run `node .\scripts\benchmark-search.mjs` with `BENCHMARK_OUTPUT=artifacts\search-benchmark.json`. Capture query/index execution details using `scripts\explain-search.mongosh.js`. The explain script refuses to run unless it sees exactly 50,000 generated records plus seven fixtures. Record both output files together; the 200 ms p95 value is a diagnostic target, not a hardware-independent acceptance gate.
