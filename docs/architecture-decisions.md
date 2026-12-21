# Architecture decisions

## One backend application

The assignment needs a focused search API. A single Spring Boot application keeps the runtime and request path small; splitting it into services would add communication and setup without improving this feature.

## Separate HTTP handling, rules and database work

The controller adapts HTTP parameters, ProductSearchCriteria normalizes and validates input, ProductSearchService builds response metadata, and MongoProductSearchRepository owns the Mongo query. This makes the code easier to follow and test.

## Use the seeded normalized name

The catalog includes `nameKey`. The API normalizes the query with Locale.ROOT and queries the normalized field, leaving display names untouched.

## Literal prefix matching

This is not a fuzzy or regex-search product. The prefix is quoted when used in the Mongo prefix expression, so metacharacters in a user's input cannot change the search meaning.

## Count and page in MongoDB

The response requires an exact total before pagination. MongoDB performs the count and retrieves only the requested page; the Java service does not load and filter the entire collection.

## Stable sorting

Names may repeat. Sorting by `nameKey` alone does not uniquely order those documents, so `_id` is the deterministic tie-breaker.

## Debounced browser requests

The React search hook owns the debounce timer and AbortController. A query change cancels pending work and aborts the previous fetch so an older result cannot replace a newer one.

## Scope exclusions

Login, administration and deployment are intentionally omitted as requested. This local assignment API should not be exposed publicly without appropriate access controls.