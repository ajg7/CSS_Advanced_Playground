import { test, expect } from '@playwright/test';

test('dev server serves the repo root', async ({ page }) => {
  const response = await page.goto('/package.json');
  expect(response.status()).toBe(200);
});
