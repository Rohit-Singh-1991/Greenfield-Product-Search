# Simple code walkthrough (Java developer)

This guide explains the application using ideas you already know from Java and Spring Boot. You do not need to know React deeply to follow the request flow.

## 1. What happens when someone searches?

Example: a user types alpha and chooses TOOLS.

1. React stores the text and selected category in the page state.
2. After the user pauses typing for 300 milliseconds, React calls the API.
3. The browser sends GET /api/products/search?q=alpha&category=TOOLS&page=0&size=20.
4. Spring's controller receives the parameters.
5. ProductSearchCriteria trims and lowercases the text and validates the category and page values.
6. ProductSearchService calls the repository.
7. MongoProductSearchRepository asks MongoDB for active products whose normalized name starts with alpha and whose category is TOOLS.
8. MongoDB returns the exact total and only the requested page.
9. Spring converts the result to JSON.
10. React stores the response and redraws the result table.

Think of it as the familiar Spring flow:

```text
HTTP request
   -> Controller
   -> Service
   -> Repository
   -> MongoDB
   <- Repository result
   <- Service response
   <- JSON response
   -> React updates the page
```

## 2. Backend classes

| Java class | Simple responsibility | Similar Spring concept |
|---|---|---|
| CatalogApiApplication | Starts the application | Spring Boot main class |
| ProductSearchController | Reads HTTP query parameters | RestController |
| ProductSearchCriteria | Normalizes and validates search values | Request validation object |
| ProductSearchService | Coordinates the search and calculates page metadata | Service |
| ProductSearchRepository | Defines what the data layer can do | Repository interface |
| MongoProductSearchRepository | Builds MongoDB filters and executes the query | Repository implementation |
| ProductDocument | Maps a MongoDB product document | Document entity |
| ProductResponse | Defines the JSON product fields | Response DTO |
| ApiExceptionHandler | Turns invalid search input into HTTP 400 | Controller advice |

### Why is the controller thin?

The controller should not contain MongoDB query logic. It only translates an HTTP request into a service call. That keeps HTTP details separate from business and database logic.

### Why do we have ProductSearchCriteria?

It makes one clean object out of four request values: prefix, category, page and size. It also ensures every request follows the same validation rules before MongoDB is called.

### Why does the repository count and fetch separately?

The response needs both the exact number of matching products before pagination and the products for the requested page only. The count query returns the first value. The second query applies sorting, skip and limit. This avoids loading the entire collection into Java.

### Why sort by name and ID?

Two products can have the same name. Sorting only by name can move equal-name records between pages. The ID is a tie-breaker, so the order is stable.

### Why store price in cents?

Money should not be stored as a floating-point number. For example, $19.99 is stored as 1999. The UI converts cents to a display value.

## 3. React explained with Java comparisons

React is the browser UI library. It is not the backend and it does not replace Spring Boot.

| React term | Think of it as |
|---|---|
| Component | A small reusable UI template |
| Props | Method parameters passed from a parent component |
| State (useState) | A value that belongs to the UI and causes a redraw when changed |
| Hook | A reusable function that adds behavior to a component |
| JSX | HTML-like syntax written inside JavaScript |
| useEffect | Code that runs when selected values change |
| map() | Similar to looping over a list to create output |

React function components are JavaScript functions. They return JSX describing what should appear on the screen.

### App.jsx

This is the main page. It owns three state values:

- query: what the user typed;
- category: the selected category;
- page: the current zero-based page number.

When one of these values changes, React redraws the page. App passes values and callback functions to smaller components.

For example, onQueryChange={updateQuery} means the search input can tell App when its text changes. App then updates the state and resets the page to zero.

### SearchFilters.jsx

This component displays the search box, category dropdown and clear button. It does not call the API. It receives current values through props and reports user changes through callback props. This is similar to a Java class receiving values and a listener.

### useProductSearch.js

This is a custom React hook. It handles the API request lifecycle:

- waits 300 milliseconds after a change before searching;
- sets the loading state;
- calls the API service;
- stores the returned products;
- shows an error if the request fails;
- cancels the previous request when the user changes the search again.

The cancellation is important. Without it, a slow old request could finish after a newer request and overwrite the latest results.

### productService.js

This file contains the actual fetch call. It builds the URL query string and converts the JSON response into a JavaScript object. Keeping this in a service file means UI components do not need to know how HTTP requests are made.

### ProductTable.jsx and Pagination.jsx

These are presentation components. ProductTable displays the rows returned by the API. Pagination displays Previous and Next buttons and reports the selected page to App. They do not know how MongoDB works.

## 4. Why not put all React code in App.jsx?

That would work for a tiny demo, but it would mix search state, API calls, filters, table rendering and pagination in one file. Splitting these responsibilities makes each part easier to read and test.

## 5. How to run it

Start MongoDB from the repository root:

```bash
docker compose up -d mongo
```

Terminal 1 — backend:

```bash
cd backend
mvn spring-boot:run
```

Terminal 2 — frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL printed in the terminal, normally http://localhost:5173.

## 6. How to test the API manually

Open this URL in a browser or use Postman:

```http
http://localhost:8080/api/products/search?q=alpha&category=TOOLS&page=0&size=20
```

| Test | What should happen |
|---|---|
| No query and no category | All active products, page by page |
| q=alpha | Names beginning with alpha |
| category=TOOLS | Active tools only |
| q=alpha and category=TOOLS | Active tools beginning with alpha |
| q=A%2BB | Literal A+B prefix, not a regex expression |
| size=0 | HTTP 400 validation response |
| Unknown category | HTTP 400 validation response |
| Page beyond the final page | Empty items and unchanged exact total |

## 7. A short explanation for a code review or interview

“I kept the backend as a single Spring Boot application because the requirement is only product search. The controller handles HTTP input, the service validates and coordinates the request, and the Mongo repository performs filtering, counting, sorting and pagination in the database. I use a normalized name field for prefix search and add the product ID as a second sort key so pagination stays stable.

On the frontend, React owns the search text, category and current page. Smaller components render the filters, results and pagination. A custom hook handles the debounced API call and cancels an older request when a new search starts. This keeps the UI responsive and prevents stale results.”

## 8. What to understand before explaining the code

1. Why prefix search is different from contains search.
2. Why inactive products are filtered in MongoDB.
3. Why the count is performed before skip and limit.
4. Why page numbers start at zero.
5. Why a stable second sort field is needed.
6. What React state means and why changing it redraws the UI.
7. Why the API call is in a service/hook instead of directly inside the table.
8. Why the previous browser request is cancelled when search input changes.