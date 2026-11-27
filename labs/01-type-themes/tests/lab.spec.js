import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { computed, rect } from '../../../tools/helpers.js';

const NORMAL = 'rgb(168, 168, 120)';
const TYPES = {
  fire: 'rgb(240, 128, 48)',
  water: 'rgb(104, 144, 240)',
  grass: 'rgb(120, 200, 80)',
  electric: 'rgb(248, 208, 48)',
};

const card = (type) => `article.card[data-type="${type}"]`;
const UNTYPED = 'article.card:not([data-type])';

test.beforeEach(async ({ page }) => {
  await page.goto('/labs/01-type-themes/lab.html');
});

async function hoverAndFinishLift(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  await page.locator(`${selector} h2`).hover();
  return page.locator(selector).evaluate(async (el) => {
    const anim = el.getAnimations().find((a) => a.transitionProperty === '--lift');
    if (!anim) return false;
    anim.finish();
    await anim.finished;
    return true;
  });
}

test('@m1.1 each type card shows its color', async ({ page }) => {
  for (const [type, color] of Object.entries(TYPES)) {
    const sel = card(type);
    expect(await computed(page, sel, 'border-top-color'), `${type} card border color`).toBe(color);
    expect(await computed(page, sel, 'border-top-width'), `${type} card border width`).toBe('6px');
    expect(await computed(page, sel, 'border-top-style'), `${type} card border style`).toBe('solid');
    expect(await computed(page, `${sel} h2`, 'color'), `${type} h2 should use --type-color`).toBe(color);
  }
});

test('@m1.1 the color flows from the variable', async ({ page }) => {
  await page.locator(card('fire')).evaluate((el) => el.style.setProperty('--type-color', 'rgb(1, 2, 3)'));
  expect(await computed(page, `${card('fire')} h2`, 'color'), 'fire h2 should follow --type-color').toBe('rgb(1, 2, 3)');
  expect(await computed(page, card('fire'), 'border-top-color'), 'fire border should follow --type-color').toBe('rgb(1, 2, 3)');
});

test('@m1.2 untyped card uses normal', async ({ page }) => {
  expect(await computed(page, UNTYPED, 'border-top-color'), 'untyped border should be Normal').toBe(NORMAL);
  expect(await computed(page, `${UNTYPED} h2`, 'color'), 'untyped h2 should be Normal').toBe(NORMAL);
});

test('@m1.2 pill uses pill-color, then type, then normal', async ({ page }) => {
  expect(await computed(page, `${card('water')} .type-pill`, 'background-color'), 'water pill should use its own --pill-color').toBe('rgb(112, 88, 152)');
  expect(await computed(page, `${card('fire')} .type-pill`, 'background-color'), 'fire pill should use the type color').toBe(TYPES.fire);
  expect(await computed(page, `${UNTYPED} .type-pill`, 'background-color'), 'untyped pill should be Normal').toBe(NORMAL);
});

test('@m1.3 invalid type color falls back to normal', async ({ page }) => {
  expect(await computed(page, card('missingno'), 'border-top-color'), 'MissingNo border should fall back to Normal').toBe(NORMAL);
  expect(await computed(page, `${card('missingno')} h2`, 'color'), 'MissingNo h2 should fall back to Normal').toBe(NORMAL);
});

test('@m1.3 hover transitions --lift', async ({ page }) => {
  const before = (await rect(page, card('fire'))).top;
  const found = await hoverAndFinishLift(page, card('fire'));
  expect(found, 'hovering the card should start a transition whose transitionProperty is --lift').toBe(true);
  const after = (await rect(page, card('fire'))).top;
  expect(before - after, 'card should rise exactly 4px when --lift finishes').toBe(4);
});

test('@m1.3 --lift does not inherit', async ({ page }) => {
  const found = await hoverAndFinishLift(page, card('fire'));
  expect(found, 'hovering the card should start a --lift transition').toBe(true);
  expect(await computed(page, `${card('fire')} h2`, '--lift'), 'h2 should not inherit --lift').toBe('0px');
});

test('@m1.4 vendor styles are layered in', async ({ page }) => {
  expect(await computed(page, card('fire'), 'padding-top'), 'vendor.css should be loaded (24px padding)').toBe('24px');
  expect(await computed(page, `${card('fire')} h2`, 'color'), 'theme should beat vendor h2 color').toBe(TYPES.fire);
});

test('@m1.4 vendor.css is imported into the vendor layer', async ({ page }) => {
  const info = await page.evaluate(() => {
    const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith('/lab.css'));
    if (!sheet) return { sheet: false };
    const rules = [...sheet.cssRules];
    const stmt = rules.find((r) => r instanceof CSSLayerStatementRule);
    const imp = rules.find((r) => r instanceof CSSImportRule && r.href.endsWith('vendor.css'));
    const block = rules.find((r) => r instanceof CSSLayerBlockRule && r.name === 'vendor');
    return {
      sheet: true,
      importLayer: imp ? imp.layerName : block ? 'vendor' : null,
      vendorInLayer: imp ? true : !!block && block.cssText.includes('#dex .card'),
      order: stmt ? [...stmt.nameList] : null,
    };
  });
  expect(info.sheet, 'lab.css should be loaded as a stylesheet').toBe(true);
  expect(info.vendorInLayer, 'lab.css should @import vendor.css into a layer (Vite may inline it as @layer vendor { ... })').toBe(true);
  expect(info.importLayer, 'vendor.css should be imported with layer(vendor)').toBe('vendor');
  expect(info.order, 'lab.css should start with @layer reset, vendor, theme, utilities;').toEqual(['reset', 'vendor', 'theme', 'utilities']);
});

test('@m1.4 utilities beat theme', async ({ page }) => {
  expect(await computed(page, '.card-note.u-muted', 'color'), '.u-muted should beat the theme').toBe('rgb(107, 107, 107)');
  const notes = {
    fire: TYPES.fire,
    water: TYPES.water,
    electric: TYPES.electric,
  };
  for (const [type, color] of Object.entries(notes)) {
    expect(await computed(page, `${card(type)} .card-note`, 'color'), `${type} note should use the type color`).toBe(color);
  }
  expect(await computed(page, `${UNTYPED} .card-note`, 'color'), 'untyped note should be Normal').toBe(NORMAL);
});

test('@m1.4 no !important', async () => {
  const css = fs.readFileSync(new URL('../lab.css', import.meta.url), 'utf8');
  expect(css, 'lab.css should declare cascade layers with @layer').toMatch(/@layer\s/);
  expect(css, 'lab.css must not contain !important').not.toContain('!important');
});
