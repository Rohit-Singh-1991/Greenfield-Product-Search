# Greenfield Product Search

A full-stack product catalogue search application built with Java 17, Spring Boot, MongoDB, React and Bootstrap.

## Scope

This assignment implements product search only. Authentication, admin screens and deployment are intentionally out of scope.

## Features

- Case-insensitive literal prefix search across product names and descriptions.
- Optional category and active-only filters.
- Whitelisted sorting by name, price or creation date.
- Server-side pagination with an accurate total count.
- Debounced search and cancellation of stale browser requests.
- Loading, empty and API error states.
- Sample products inserted when the MongoDB collection is empty.

## Requirements

- Java 17+
- Maven 3.8+
- Node.js 20+
- MongoDB 6+ (local instance or a MongoDB-compatible connection string)

## Run locally

Start MongoDB locally, then start the backend:

```bash
cd backend
mvn spring-boot:run
```

The API listens on http://localhost:8080.

Start the frontend in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

Set `MONGODB_URI` to override the default MongoDB connection. Set `FRONTEND_ORIGIN` if the UI uses a different origin. The frontend can use `VITE_API_URL` to point to another API host.

## API

`GET /api/products`

| Parameter | Default | Description |
|---|---:|---|
| `q` | empty | Case-insensitive literal prefix search |
| `category` | empty | Exact category filter |
| `activeOnly` | false | Return only active products |
| `sortBy` | name | name, price or createdAt |
| `direction` | asc | asc or desc |
| `page` | 0 | Zero-based page number |
| `size` | 12 | Page size, from 1 to 100 |

Example:

```http
GET http://localhost:8080/api/products?q=wire&activeOnly=true&sortBy=price&direction=desc&page=0&size=12
```

The response includes `content`, `page`, `size`, `totalElements`, `totalPages`, `first` and `last`.

## Tests

Backend:

```bash
mvn -f backend/pom.xml test
```

Frontend:

```bash
cd frontend
npm install
npm test
npm run build
```

GitHub Actions runs backend tests, frontend tests and the production frontend build on pushes and pull requests.

## Manual test checklist

1. Start MongoDB and the backend. Open `/api/products` and confirm that the API returns sample products.
2. Start the frontend and confirm the catalogue appears.
3. Search for `wire`; matching product names or descriptions should begin with the term, ignoring case.
4. Search for a term containing regex punctuation, such as `.`; it must be treated literally.
5. Select a category and verify that results are restricted to it.
6. Enable active-only and verify inactive products disappear.
7. Try each sort option and verify the order.
8. Use pagination with more than 12 matching products and verify totals and navigation.
9. Search for a term with no matches and verify the empty state.
10. Stop the API while the UI is open and verify a readable error is displayed.

## Design notes

Search input is escaped before it is used in a MongoDB regular expression. User input therefore cannot inject regex operators. Sorting is restricted to known fields and page size is bounded. The count query uses the same filters as the data query so pagination metadata represents the complete matching set.

## AI assistance and verification

AI assistance was used to help draft parts of the implementation and documentation. Review, run and understand the code before presenting it. GitHub Actions is configured to provide build and test results; those results, rather than assumptions, should be used as the verification record.
