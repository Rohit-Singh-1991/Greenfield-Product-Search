import os from 'node:os';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// Run from the repository root after loading the 50,007-row dataset and
// starting the API. Defaults to 10 warm-ups and 60 measured broad searches.
const endpoint = process.env.SEARCH_URL || 'http://localhost:8080/api/products/search';
const iterations = Number(process.env.ITERATIONS || 60);
const outputPath = process.env.BENCHMARK_OUTPUT;

if (!Number.isInteger(iterations) || iterations < 1) {
  throw new Error('ITERATIONS must be a positive integer.');
}

const samples = [];
let activeProductCount = null;

for (let index = 0; index < iterations + 10; index += 1) {
  const startedAt = performance.now();
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(30_000) });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  const body = await response.json();
  if (!Array.isArray(body.items) || typeof body.total !== 'number') {
    throw new Error('Unexpected search response.');
  }

  activeProductCount = body.total;
  const elapsed = performance.now() - startedAt;
  if (index >= 10) samples.push(elapsed);
}

samples.sort((left, right) => left - right);
const percentile = fraction =>
  samples[Math.min(samples.length - 1, Math.ceil(fraction * samples.length) - 1)];
const cpus = os.cpus();

const report = {
  endpoint,
  measuredAt: new Date().toISOString(),
  warmupRequests: 10,
  measuredRequests: iterations,
  apiReportedActiveProductCount: activeProductCount,
  latencyMs: {
    p50: Number(percentile(0.50).toFixed(2)),
    p95: Number(percentile(0.95).toFixed(2)),
    max: Number(samples.at(-1).toFixed(2)),
  },
  diagnosticP95TargetMs: 200,
  diagnosticP95TargetMet: percentile(0.95) <= 200,
  environment: {
    platform: os.platform(),
    release: os.release(),
    architecture: os.arch(),
    cpuModel: cpus[0]?.model || 'unknown',
    logicalCpuCount: cpus.length,
    totalMemoryGb: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
  },
  notes: [
    'The 200 ms p95 target is diagnostic and depends on the host environment.',
    'Run scripts/explain-search.mongosh.js against the same database to capture MongoDB version, seed count, indexes and execution statistics.',
    'The API count is the number of active matching products, not the total number of stored documents.',
  ],
};

const serialized = JSON.stringify(report, null, 2);
console.log(serialized);

if (outputPath) {
  const destination = resolve(outputPath);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, `${serialized}\n`, 'utf8');
  console.log(`Performance report written to ${destination}`);
}
