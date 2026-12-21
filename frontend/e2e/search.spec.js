import { expect, test } from '@playwright/test';

const products = [
  { id: 'MOCK-001', name: 'Alpha Drill', category: 'TOOLS', priceCents: 1299 },
  { id: 'MOCK-002', name: 'Alpha Driver', category: 'TOOLS', priceCents: 1599 },
  { id: 'MOCK-003', name: 'Alpha Notebook', category: 'OFFICE', priceCents: 499 },
  ...Array.from({ length: 22 }, (_, index) => ({
    id: `PAGE-${String(index + 1).padStart(3, '0')}`,
    name: `Page Item ${String(index + 1).padStart(2, '0')}`,
    category: 'TOOLS',
    priceCents: 1000 + index,
  })),
];

async function fulfillSearch(route, matching) {
  const url = new URL(route.request().url());
  const pageNumber = Number(url.searchParams.get('page') || 0);
  const size = Number(url.searchParams.get('size') || 20);
  const items = matching.slice(pageNumber * size, (pageNumber + 1) * size);

  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      items,
      page: pageNumber,
      size,
      total: matching.length,
      totalPages: Math.ceil(matching.length / size),
    }),
  });
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/products/search**', async (route) => {
    const url = new URL(route.request().url());
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = url.searchParams.get('category') || '';

    if (query === 'server-error') {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Catalog service is temporarily unavailable.' }),
      });
      return;
    }

    const matching = products.filter((product) =>
      product.name.toLowerCase().startsWith(query)
      && (!category || product.category === category)
    );

    await fulfillSearch(route, matching);
  });
});

test('searches by name and category, then clears filters', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Product catalog' })).toBeVisible();

  await page.getByLabel('Product name').fill('Alpha');
  await expect(page.getByText('Alpha Drill')).toBeVisible();
  await expect(page.getByText('Alpha Driver')).toBeVisible();
  await expect(page.getByText('Alpha Notebook')).toBeVisible();

  await page.getByLabel('Category').selectOption('TOOLS');
  await expect(page.getByText('Alpha Drill')).toBeVisible();
  await expect(page.getByText('Alpha Driver')).toBeVisible();
  await expect(page.getByText('Alpha Notebook')).toHaveCount(0);

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByLabel('Product name')).toHaveValue('');
  await expect(page.getByLabel('Category')).toHaveValue('');
  await expect(page.getByText('Alpha Notebook')).toBeVisible();
});

test('keeps the search controls usable at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  await expect(page.getByLabel('Product name')).toBeVisible();
  await expect(page.getByLabel('Category')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test('paginates results without loading the full result set into the table', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Product name').fill('Page Item');

  await expect(page.getByText('22 products found')).toBeVisible();
  await expect(page.getByText('Page Item 01')).toBeVisible();
  await expect(page.getByText('Page Item 20')).toBeVisible();
  await expect(page.getByText('Page Item 21')).toHaveCount(0);

  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByText('Showing page 2 of 2')).toBeVisible();
  await expect(page.getByText('Page Item 21')).toBeVisible();
  await expect(page.getByText('Page Item 22')).toBeVisible();
  await expect(page.getByText('Page Item 01')).toHaveCount(0);
});

test('debounces rapid typing and prevents a slower old response replacing newer results', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('25 products found')).toBeVisible();

  await page.unroute('**/api/products/search**');

  const requests = [];
  let markSlowRequestStarted;
  const slowRequestStarted = new Promise((resolve) => {
    markSlowRequestStarted = resolve;
  });

  await page.route('**/api/products/search**', async (route) => {
    const url = new URL(route.request().url());
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = url.searchParams.get('category') || '';
    requests.push(query);

    if (query === 'alpha') {
      markSlowRequestStarted();
      await new Promise((resolve) => setTimeout(resolve, 1200));

      // The hook should have aborted this request after the query changed.
      try {
        await fulfillSearch(route, products.filter((product) =>
          product.name.toLowerCase().startsWith(query)
          && (!category || product.category === category)
        ));
      } catch {
        // An aborted browser request is the expected outcome in this branch.
      }
      return;
    }

    const matching = products.filter((product) =>
      product.name.toLowerCase().startsWith(query)
      && (!category || product.category === category)
    );
    await fulfillSearch(route, matching);
  });

  const searchInput = page.getByLabel('Product name');
  await searchInput.fill('A');
  await searchInput.fill('Al');
  await searchInput.fill('Alpha');
  await slowRequestStarted;

  expect(requests).toEqual(['alpha']);

  await searchInput.fill('Alpha Drill');
  await expect(page.getByText('Alpha Drill')).toBeVisible();
  await expect(page.getByText('Alpha Driver')).toHaveCount(0);

  // Allow the deliberately delayed request to finish its handler. It must not
  // overwrite the result from the most recent query.
  await page.waitForTimeout(1000);
  await expect(page.getByText('Alpha Drill')).toBeVisible();
  await expect(page.getByText('Alpha Driver')).toHaveCount(0);
  expect(requests).toEqual(['alpha', 'alpha drill']);
});

test('shows a clear empty state and a readable API error', async ({ page }) => {
  await page.goto('/');
  const searchInput = page.getByLabel('Product name');

  await searchInput.fill('no-such-catalog-item');
  await expect(page.getByRole('heading', { name: 'No products found' })).toBeVisible();
  await expect(page.getByText('0 products found')).toBeVisible();

  await searchInput.fill('server-error');
  await expect(page.getByRole('alert')).toHaveText(
    'Catalog service is temporarily unavailable.',
  );
});
