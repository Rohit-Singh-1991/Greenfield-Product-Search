// Full API acceptance suite for the deterministic 50,007-record assignment dataset.
// Run after scripts/seed-local-50000.js and the Spring Boot API are running:
//   node scripts/acceptance-check.mjs
//
// SEARCH_URL may override the endpoint, for example:
//   SEARCH_URL=http://localhost:8080/api/products/search node scripts/acceptance-check.mjs

const endpoint = process.env.SEARCH_URL || 'http://localhost:8080/api/products/search';
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(params = {}) {
  const query = new URLSearchParams(params);
  const response = await fetch(`${endpoint}?${query.toString()}`, {
    signal: AbortSignal.timeout(30_000),
  });
  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await response.json()
    : await response.text();
  return { status: response.status, body };
}

async function search(params = {}) {
  const response = await request(params);
  assert(response.status === 200, `Expected HTTP 200, received ${response.status}: ${JSON.stringify(response.body)}`);
  return response.body;
}

async function assertBadRequest(params, label) {
  const response = await request(params);
  assert(response.status === 400, `${label}: expected HTTP 400, received ${response.status}`);
}

async function check(name, action) {
  try {
    await action();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL  ${name} — ${error.message}`);
  }
}

console.log(`Target API: ${endpoint}`);

await check('Active Alpha Drill fixtures return exactly FIX-001 and FIX-002', async () => {
  const result = await search({ q: 'alpha drill', category: 'TOOLS', page: 0, size: 20 });
  const ids = result.items.map(item => item.id);
  assert(result.total === 2 && ids.join(',') === 'FIX-001,FIX-002',
    `Unexpected IDs=${ids.join(',')}, total=${result.total}`);
});

await check('Active Alpha Driver fixture returns FIX-003 only', async () => {
  const result = await search({ q: 'alpha driver', category: 'TOOLS', page: 0, size: 20 });
  const ids = result.items.map(item => item.id);
  assert(result.total === 1 && ids.join(',') === 'FIX-003',
    `Unexpected IDs=${ids.join(',')}, total=${result.total}`);
});

await check('Hidden Alpha fixture is excluded from search', async () => {
  const result = await search({ q: 'alpha hidden', category: 'TOOLS', page: 0, size: 20 });
  assert(result.total === 0 && result.items.length === 0,
    `Hidden fixture unexpectedly returned: ${result.total}`);
});

await check('Literal plus sign matches A+B only', async () => {
  const result = await search({ q: 'A+B', page: 0, size: 20 });
  const ids = result.items.map(item => item.id);
  assert(result.total === 1 && ids.length === 1 && ids[0] === 'FIX-005',
    `Unexpected IDs=${ids.join(',')}, total=${result.total}`);
});

await check('Regex metacharacters are treated literally', async () => {
  const result = await search({ q: '.*', page: 0, size: 20 });
  assert(result.total === 0 && result.items.length === 0,
    `Expected no matches, received total=${result.total}`);
});

await check('Category filter combines with prefix search', async () => {
  const result = await search({ q: 'alpha', category: 'OFFICE', page: 0, size: 100 });
  assert(result.total === 1573 && result.items.length === 100,
    `Unexpected OFFICE count/page size: total=${result.total}, returned=${result.items.length}`);
  assert(result.items.every(item => item.category === 'OFFICE'),
    'Category filter returned a non-OFFICE product');

  const first = await search({ q: 'alpha notebook', category: 'OFFICE', page: 0, size: 100 });
  let fixtureFound = first.items.some(item => item.id === 'FIX-007');
  for (let page = 1; !fixtureFound && page < first.totalPages; page += 1) {
    const resultPage = await search({
      q: 'alpha notebook', category: 'OFFICE', page, size: 100,
    });
    fixtureFound = resultPage.items.some(item => item.id === 'FIX-007');
  }
  assert(fixtureFound, 'FIX-007 was not found on any page of the OFFICE Alpha Notebook prefix');

  const beyondLastPage = await search({
    q: 'alpha notebook', category: 'OFFICE', page: first.totalPages, size: 100,
  });
  assert(beyondLastPage.items.length === 0
    && beyondLastPage.total === first.total
    && beyondLastPage.totalPages === first.totalPages,
  'A valid page beyond the last page must be empty and preserve exact totals');
});

await check('Pagination returns stable, distinct pages with exact totals', async () => {
  const pages = [];
  for (let page = 0; page <= 2; page += 1) {
    pages.push(await search({ q: 'alpha', category: 'TOOLS', page, size: 2 }));
  }
  const ids = pages.map(result => result.items.map(item => item.id));
  assert(ids.every(pageIds => pageIds.length === 2), 'Expected two results on each of the first three pages');
  assert(new Set(ids.flat()).size === 6, 'Page IDs are not distinct');
  assert(pages.every(result => result.total === 1569 && result.totalPages === 785),
    'Unexpected exact total or totalPages metadata');
  assert(ids[0].join(',') === 'LOAD-000001,LOAD-000181',
    `Unexpected page 0 IDs: ${ids[0].join(',')}`);
  assert(ids[1].join(',') === 'LOAD-000361,LOAD-000541',
    `Unexpected page 1 IDs: ${ids[1].join(',')}`);
});

await check('Invalid page, size, category, query length and nonnumeric size return 400', async () => {
  await assertBadRequest({ page: -1 }, 'negative page');
  await assertBadRequest({ page: 1001 }, 'page over maximum');
  await assertBadRequest({ size: 0 }, 'size zero');
  await assertBadRequest({ size: 101 }, 'size over maximum');
  await assertBadRequest({ category: 'TO' }, 'invalid category');
  await assertBadRequest({ q: 'x'.repeat(81) }, 'query over 80 characters');
  await assertBadRequest({ size: 'abc' }, 'nonnumeric size');
});

await check('No-match response has zero total and zero pages', async () => {
  const result = await search({
    q: 'definitely-no-such-product-xyz', page: 0, size: 20,
  });
  assert(result.items.length === 0 && result.total === 0 && result.totalPages === 0,
    `Unexpected empty response: total=${result.total}, pages=${result.totalPages}`);
});

console.log('');
console.log(`Acceptance summary: ${passed} passed; ${failed} failed.`);
console.log(JSON.stringify({ endpoint, passed, failed, success: failed === 0 }));
if (failed > 0) process.exitCode = 1;
