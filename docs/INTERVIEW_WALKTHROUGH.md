# Interview walkthrough

This note is a short guide to the decisions in SearchHub. Start with the request flow, then explain the search rules and trade-offs.

## 1. One-minute project explanation

"I built a product catalogue search application. The UI is React with Bootstrap, the API is Java 21 and Spring Boot, and MongoDB stores the catalogue. A user can search by the beginning of a product name, filter by category and move through paginated results. I kept the scope focused on search; there is no login or product administration."

## 2. Follow one request end to end

Example:

`GET /api/products/search?q=alpha&category=TOOLS&page=0&size=20`

1. **React page — `frontend/src/App.jsx`:** keeps the search text, category and current page in state. Changing a filter returns to page zero.
2. **Search hook — `frontend/src/hooks/useProductSearch.js`:** waits briefly after typing before calling the API. It cancels the previous request when the user changes the search, so an older response cannot replace newer results.
3. **API service — `frontend/src/services/productService.js`:** builds the URL query parameters, calls `fetch`, and converts an HTTP error into a message the page can show.
4. **Controller — `ProductSearchController`:** receives the HTTP parameters and validates page and page-size limits.
5. **Criteria — `ProductSearchCriteria`:** normalizes the input and represents the validated search options in one place.
6. **Service — `ProductSearchService`:** coordinates the repository call and builds the response metadata.
7. **Mongo repository — `MongoProductSearchRepository`:** applies the database filter, counts matches and fetches only the requested page.
8. **Response:** Spring returns the page data and metadata; React displays the rows, count, loading state or error.

## 3. Important design decisions

### Why use a normalized name field?

The stored `nameKey` is lowercase. The incoming query is normalized the same way, which makes case-insensitive prefix matching straightforward.

### Why escape user input in the prefix search?

The search text is user input, not a regular-expression expression. Treating it literally prevents characters such as `+` or `[` from changing the meaning of the query.

### Why paginate in MongoDB?

The catalogue can contain many records. The database filters, counts, sorts and returns one page, rather than sending the full collection to the browser.

### Why sort by name and then ID?

A name alone may not be unique. Adding the ID as a second sort key makes the order deterministic, which avoids records moving unpredictably between pages.

### Why validate page and size?

It protects the API from invalid or excessive requests and gives the caller a clear HTTP 400 response instead of silently returning an unexpected page.

### Why debounce and cancel requests?

Typing can generate many search events. Debouncing reduces unnecessary API calls; cancellation prevents an old request from winning a race against a newer search.

## 4. Files to open during a code walkthrough

| Area | File | What to explain |
|---|---|---|
| UI state | `frontend/src/App.jsx` | State, filter changes and page reset |
| UI components | `frontend/src/components/SearchFilters.jsx` | Controlled inputs and callbacks |
| Async flow | `frontend/src/hooks/useProductSearch.js` | Debounce, loading, errors and cancellation |
| HTTP call | `frontend/src/services/productService.js` | Query parameters and error handling |
| API boundary | `ProductSearchController.java` | Endpoint and request validation |
| Search input | `ProductSearchCriteria.java` | Normalization and allowed values |
| Business flow | `ProductSearchService.java` | Orchestration and response mapping |
| Database query | `MongoProductSearchRepository.java` | Criteria, count, sort and pagination |

## 5. Questions worth practising

- **Why separate Controller, Service and Repository?** Each class has one clear responsibility: HTTP handling, application flow and database access.
- **What happens when no product matches?** The API returns an empty item list, total zero and zero total pages; the UI shows an empty state.
- **How do you avoid regex injection?** Escape the user-provided prefix before using it in the MongoDB regex query.
- **How is pagination stable?** Sort by normalized name and a unique ID.
- **What happens for page 1001 or size 101?** Validation rejects the request with HTTP 400.
- **How would you scale this further?** Keep the API stateless, use a managed persistent MongoDB deployment, monitor query plans and latency, and consider cursor-based pagination for very deep result sets.

## 6. Be clear about the demo hosting

The current free Render demo may sleep after inactivity and its local database is re-seeded after a restart. The first request can therefore be slow. This is a reviewer demo deployment, not a claim of durable production database hosting.
