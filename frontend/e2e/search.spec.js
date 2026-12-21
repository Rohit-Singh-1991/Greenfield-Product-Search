import { expect, test } from '@playwright/test';

const products = [
  { id: 'FIX-001', name: 'Alpha Drill', category: 'TOOLS', priceCents: 1299 },
  { id: 'FIX-002', name: 'Alpha Driver', category: 'TOOLS', priceCents: 1599 },
  { id: 'FIX-004', name: 'Alpha Notebook', category: 'OFFICE', priceCents: 499 },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/products/search**', async (route) => {
    const url = new URL(route.request().url());
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = url.searchParams.get('category') || '';
    const pageNumber = Number(url.searchParams.get('page') || 0);
    const size = Number(url.searchParams.get('size') || 20);
    const matching = products.filter((product) =>
      product.name.toLowerCase().startsWith(query)
      && (!category || product.category === category)
    );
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
