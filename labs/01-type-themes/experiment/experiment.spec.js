import { test, expect } from '@playwright/test';

const NAMES = ['crimson', 'goldenrod', 'royalblue', 'seagreen', 'slategray', 'darkorange', 'orchid'];

const HEADINGS = [
  ['a', ':is(#hero, .card) h2 vs later .card h2'],
  ['b', ':where(#zone-b) h2 vs later plain h2'],
  ['c', 'unlayered h2 vs @layer kit #zone-c h2'],
  ['d', '!important in @layer early vs @layer late'],
];

test('who wins', async ({ page }) => {
  await page.goto('/labs/01-type-themes/experiment/index.html');

  const byRgb = await page.evaluate((names) => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const map = {};
    for (const name of names) {
      probe.style.setProperty('color', name, 'important');
      map[getComputedStyle(probe).color] = name;
    }
    probe.remove();
    return map;
  }, NAMES);

  const rows = [];
  for (const [id, matchup] of HEADINGS) {
    const heading = page.locator(`#${id}`);
    await expect(heading).toBeVisible();
    const rgb = await heading.evaluate((el) => getComputedStyle(el).color);
    rows.push({ heading: `#${id}`, matchup, winner: byRgb[rgb] ?? `unknown ${rgb}` });
  }

  const line = (h, m, w) => `${h.padEnd(8)}| ${m.padEnd(44)}| ${w}`;
  console.log(['', 'Experiment 1: Who wins?', line('heading', 'matchup', 'winner'), '-'.repeat(68),
    ...rows.map((r) => line(r.heading, r.matchup, r.winner))].join('\n'));
});
