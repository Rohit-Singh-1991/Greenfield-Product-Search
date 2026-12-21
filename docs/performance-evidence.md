# Search performance evidence

## Recorded CI run

- Workflow: [Verify — run 50896702091](https://github.com/Rohit-Singh-1991/Greenfield-Product-Search/actions/runs/50896702091)
- Workflow artifact: `searchhub-performance-evidence`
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
| p50 | 23.19 ms |
| p95 | 27.25 ms |
| Maximum | 28.07 ms |
| Diagnostic p95 target | 200 ms |
| Target result on this runner | Met |

The 200 ms p95 value is a diagnostic target and is not a guarantee for different hardware, database settings or concurrent workloads. Do not describe these CI numbers as measurements from a developer workstation.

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

From the repository root, after loading the disposable 50,007-row assignment dataset and starting the API:

```powershell
New-Item -ItemType Directory -Force .\artifacts | Out-Null
$env:BENCHMARK_OUTPUT = "artifacts\search-benchmark.json"
node .\scripts\benchmark-search.mjs
Remove-Item Env:BENCHMARK_OUTPUT

cmd.exe /d /c "docker exec -i searchhub-mongo mongosh searchhub_catalog --quiet < scripts\explain-search.mongosh.js > artifacts\mongodb-explain.json"
```

The explain script verifies the dataset counts before reporting plans. The full raw outputs are retained in the linked GitHub Actions artifact.
