import { test, expect } from '@playwright/test';
import { computed } from '../helpers.js';

const setRange = (page, selector, value) =>
  page.locator(selector).evaluate((el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

async function openWithTarget(page) {
  await page.route('**/labs/01-type-themes/targets/targets.json', (route) =>
    route.fulfill({ json: { width: 480, height: 160, targets: [{ name: 'badges', file: 'badges.png' }] } }));
  await page.route('**/labs/01-type-themes/targets/badges.png', (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }));
  await page.goto('/gallery/compare.html?lab=01');
  await expect(page.locator('img.target')).toHaveAttribute('src', /badges\.png$/);
}

test('index lists all labs with status', async ({ page }) => {
  await page.goto('/gallery/');
  await expect(page.locator('.lab-card')).toHaveCount(8);
  const open = page.locator('.lab-card[data-status="open"]');
  await expect(open).toHaveCount(1);
  await expect(open.locator('a[href$="compare.html?lab=01"]')).toHaveCount(1);
});

test('compare shows live art and target', async ({ page, request }) => {
  await page.goto('/gallery/compare.html?lab=01');
  await expect(page.locator('iframe#live')).toHaveAttribute('src', /\/labs\/01-type-themes\/art\.html$/);

  const cfg = await request.get('/labs/01-type-themes/targets/targets.json');
  const hasCfg = cfg.ok() && (cfg.headers()['content-type'] ?? '').includes('json');
  if (!hasCfg) await expect(page.locator('.no-target')).toBeVisible();

  const png = await request.get('/labs/01-type-themes/targets/badges.png');
  const hasPng = png.status() === 200 && (png.headers()['content-type'] ?? '').includes('image/png');
  test.skip(!hasPng, 'badges.png target not created yet');
  await expect(page.locator('img.target')).toHaveAttribute('src', /badges\.png$/);
});

test('difference mode applies mix-blend-mode', async ({ page }) => {
  await openWithTarget(page);
  await page.locator('[data-mode="difference"]').click();
  expect(await computed(page, '.layer-top', 'mix-blend-mode')).toBe('difference');
});

test('onion mode opacity follows slider', async ({ page }) => {
  await openWithTarget(page);
  await page.locator('[data-mode="onion"]').click();
  await setRange(page, 'input#opacity', '0.3');
  expect(await computed(page, '.layer-top', 'opacity')).toBe('0.3');
});

test('slider mode clips the top layer to the reveal value', async ({ page }) => {
  await openWithTarget(page);
  await page.locator('[data-mode="slider"]').click();
  await setRange(page, 'input#reveal', '25');
  expect(await computed(page, '.layer-top', 'clip-path')).toBe('inset(0px 75% 0px 0px)');
});

test('missing target shows placeholder', async ({ page }) => {
  await page.goto('/gallery/compare.html?lab=02');
  await expect(page.locator('.no-target')).toBeVisible();
});

test('without a target the live art shows whole and modes are hidden', async ({ page }) => {
  await page.route('**/labs/01-type-themes/targets/**', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/gallery/compare.html?lab=01');
  await expect(page.locator('.no-target')).toBeVisible();
  expect(await computed(page, 'iframe#live', 'clip-path')).toBe('none');
  expect(await computed(page, 'iframe#live', 'opacity')).toBe('1');
  await expect(page.locator('.modes')).toBeHidden();
  await expect(page.locator('input#reveal')).toBeHidden();
  await expect(page.locator('input#opacity')).toBeHidden();
});

test('gallery pages have no horizontal scroll at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const url of ['/gallery/', '/gallery/compare.html?lab=01']) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});
