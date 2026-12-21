# Search performance and acceptance evidence

## Final verified CI run

- Workflow: [Verify — run 50897109328](https://github.com/Rohit-Singh-1991/Greenfield-Product-Search/actions/runs/50897109328)
- Workflow artifact: [searchhub-performance-evidence (artifact 17478538013)](https://github.com/Rohit-Singh-1991/Greenfield-Product-Search/actions/artifacts/17478538013)
- Overall result: **4 of 4 CI jobs passed**
- Full-fixture API acceptance: **9 passed, 0 failed**
- Measured: 10 warm-up requests followed by 60 sequential broad searches
- Dataset: 50,007 documents (50,000 generated + 7 deterministic fixtures)
- MongoDB: 7.0.50

The benchmark ran on a GitHub-hosted Linux runner, not on the developer's workstation:

| Environment | Value |
|---|---|
| OS | Linux 7.0.0-1024-azure |
| CPU | AMD EPYC 7763 64-Core Processor |
| Logical CPUs | 4 |
| RAM | 15.6 GB |

## HTTP search latency

| Metric | Measured |
|---|---:|
| p50 | 21.68 ms |
| p95 | 24.32 ms |
| Maximum | 30.06 ms |
| Diagnostic p95 target | 200 ms |
| Target result on this runner | Met |

The 200 ms p95 value is a diagnostic target and is not a guarantee for different hardware, database settings or concurrent workloads. Do not describe these CI numbers as measurements from a developer workstation.

## Full-fixture API acceptance

The CI acceptance script `scripts/acceptance-check.mjs` ran against the live Spring Boot API backed by the full 50,007-document MongoDB seed:

| Check | Result |
|---|---|
| Active Alpha Drill fixtures: exactly FIX-001 and FIX-002 | PASS |
| Active Alpha Driver fixture: exactly FIX-003 | PASS |
| Inactive Alpha fixture excluded | PASS |
| Literal plus sign matches A+B only | PASS |
| Regex metacharacters treated literally | PASS |
| Category filter combined with prefix search | PASS |
| Stable, distinct pages and exact totals | PASS |
| Invalid page/size/category/query return HTTP 400 | PASS |
| No-match response has zero total and zero pages | PASS |

The uploaded artifact contains the complete `acceptance-check.log`, benchmark JSON and MongoDB explain JSON.

## Full-fixture API acceptance

The same workflow run also executed `scripts/acceptance-check.mjs` against the 50,007-record dataset:

- 9 checks passed; 0 failed.
- Covered active fixture inclusion/exclusion, literal A+B and regex input, category-prefix filtering, stable pagination, invalid inputs and empty results.
- The suite also verifies that a valid page beyond the last results returns an empty item list without changing the exact total or totalPages.

## Dataset and indexes

| Dataset measure | Count |
|---|---:|
| Total documents | 50,007 |
| Generated documents | 50,000 |
| Deterministic fixtures | 7 |
| Active documents | 47,065 |
| Inactive documents | 2,942 |

The collection contains the declared compound indexes:

- `active_name_id_idx`: `active, nameKey, _id`
- `active_category_name_id_idx`: `active, category, nameKey, _id`

## MongoDB execution-plan results

| Query shape | Winning stages / index | Keys examined | Documents examined | Returned |
|---|---|---:|---:|---:|
| Broad active page | LIMIT → FETCH → IXSCAN / `active_name_id_idx` | 20 | 20 | 20 |
| Literal alpha prefix | LIMIT → FETCH → IXSCAN / `active_name_id_idx` | 20 | 20 | 20 |
| Alpha + TOOLS prefix | LIMIT → FETCH → IXSCAN / `active_category_name_id_idx` | 20 | 20 | 20 |
| Alpha + TOOLS exact count | IXSCAN / `active_category_name_id_idx` | 1,570 | 0 | 1,569 |

These explain results confirm that the tested query shapes use the intended indexes rather than a collection scan. The exact-count query is covered by the index in this run (zero documents fetched).

## Reproduction

From the repository root, against a disposable assignment database only, after loading the 50,007-row dataset and starting the API:

```powershell
node .\\scripts\\acceptance-check.mjs

New-Item -ItemType Directory -Force .\\artifacts | Out-Null
$env:BENCHMARK_OUTPUT = "artifacts\\search-benchmark.json"
node .\\scripts\\benchmark-search.mjs
Remove-Item Env:BENCHMARK_OUTPUT

cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog --quiet < scripts\\explain-search.mongosh.js > artifacts\\mongodb-explain.json"
```

The acceptance script validates the full fixture-specific contract. The explain script verifies dataset counts before reporting plans. The full raw outputs are retained in the linked GitHub Actions artifact.
