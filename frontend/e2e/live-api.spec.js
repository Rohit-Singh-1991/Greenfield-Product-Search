import { expect, test } from '@playwright/test';

test('the browser search page uses the live Spring Boot and MongoDB API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('10 products found')).toBeVisible();

  await page.getByLabel('Product name').fill('Alpha');
  await expect(page.getByText('6 products found')).toBeVisible();
  await expect(page.getByText('Alpha Cordless Drill')).toBeVisible();
  await expect(page.getByText('Alpha Wireless Mouse')).toBeVisible();

  await page.getByLabel('Category').selectOption('TOOLS');
  await expect(page.getByText('2 products found')).toBeVisible();
  await expect(page.getByText('Alpha Cordless Drill')).toBeVisible();
  await expect(page.getByText('Alpha Drill Bit Set')).toBeVisible();
  await expect(page.getByText('Alpha Notebook')).toHaveCount(0);
});

test('the real API applies active filtering and treats regex characters literally', async ({ request }) => {
  const hidden = await request.get('/api/products/search?q=Gamma');
  expect(hidden.status()).toBe(200);
  expect((await hidden.json()).total).toBe(0);

  const plus = await request.get('/api/products/search?q=A%2BB');
  expect(plus.status()).toBe(200);
  const plusBody = await plus.json();
  expect(plusBody.total).toBe(1);
  expect(plusBody.items.map(item => item.id)).toEqual(['SAMPLE-010']);

  const regex = await request.get('/api/products/search?q=%2E%2A');
  expect(regex.status()).toBe(200);
  expect((await regex.json()).total).toBe(0);
});

test('the real API paginates deterministically and rejects invalid bounds', async ({ request }) => {
  const first = await request.get('/api/products/search?q=alpha&page=0&size=2');
  const second = await request.get('/api/products/search?q=alpha&page=1&size=2');
  expect(first.status()).toBe(200);
  expect(second.status()).toBe(200);

  const firstBody = await first.json();
  const secondBody = await second.json();
  expect(firstBody.total).toBe(6);
  expect(firstBody.totalPages).toBe(3);
  expect(firstBody.items).toHaveLength(2);
  expect(secondBody.items).toHaveLength(2);
  expect(firstBody.items.map(item => item.id).some(id =>
    secondBody.items.some(item => item.id === id)
  )).toBe(false);

  const invalidPage = await request.get('/api/products/search?page=1001');
  const invalidSize = await request.get('/api/products/search?size=101');
  expect(invalidPage.status()).toBe(400);
  expect(invalidSize.status()).toBe(400);
});
