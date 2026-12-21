// Run from repository root: node scripts/benchmark-search.mjs
// Defaults to 10 warm-up calls + 60 measured broad searches.
const endpoint = process.env.SEARCH_URL || 'http://localhost:8080/api/products/search';
const iterations = Number(process.env.ITERATIONS || 60);
if (!Number.isInteger(iterations) || iterations < 1) throw new Error('ITERATIONS must be a positive integer.');
const samples = [];
for (let i = 0; i < iterations + 10; i++) {
  const start = performance.now();
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  const body = await response.json();
  if (!Array.isArray(body.items) || typeof body.total !== 'number') throw new Error('Unexpected search response.');
  const elapsed = performance.now() - start;
  if (i >= 10) samples.push(elapsed);
}
samples.sort((a, b) => a - b);
const at = p => samples[Math.min(samples.length - 1, Math.ceil(p * samples.length) - 1)];
console.log(JSON.stringify({
  endpoint, warmupRequests: 10, measuredRequests: iterations,
  p50Ms: Number(at(0.50).toFixed(2)),
  p95Ms: Number(at(0.95).toFixed(2)),
  maxMs: Number(samples.at(-1).toFixed(2)),
  reminder: 'Record CPU, RAM, OS, MongoDB version, and db.products.countDocuments() with this result.'
}, null, 2));
