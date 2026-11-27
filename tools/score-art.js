import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { freezeAt } from './helpers.js';
import { resolveLab } from './lab-path.js';

export function scoreImages(actual, expected) {
  const a = PNG.sync.read(actual);
  const b = PNG.sync.read(expected);
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`size mismatch: got ${a.width}x${a.height}, target ${b.width}x${b.height}`);
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const bad = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
  return { match: 1 - bad / (a.width * a.height), diff: PNG.sync.write(diff) };
}

export function loadTargets(labDir) {
  const cfg = JSON.parse(fs.readFileSync(path.join(labDir, 'targets', 'targets.json'), 'utf8'));
  return {
    width: cfg.width,
    height: cfg.height,
    passAt: cfg.passAt ?? 0.97,
    targets: (cfg.targets ?? []).map((t) => ({ name: t.name, file: t.file, time: t.time ?? null })),
  };
}

const pct = (n) => `${Number((n * 100).toFixed(1))}%`;

async function main(argv) {
  const update = argv.includes('--update');
  const labArg = argv.find((a) => !a.startsWith('--'));
  if (!labArg) throw new Error('usage: node tools/score-art.js <lab> [--update] [--force]');

  if (update && !argv.includes('--force')) {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
    if (branch === 'main') {
      console.error('Refusing --update on main: targets are rendered on the solutions branch (use --force to override).');
      return 1;
    }
  }

  const { dir, slug } = resolveLab(labArg);
  const { width, height, passAt, targets } = loadTargets(dir);

  if (!update) {
    const missing = targets.find((t) => !fs.existsSync(path.join(dir, 'targets', t.file)));
    if (missing) throw new Error(`no target yet for ${missing.name}`);
  }

  const { createServer } = await import('vite');
  const { chromium } = await import('@playwright/test');
  const server = await createServer({ server: { port: 3201, strictPort: true } });
  let browser;
  let allPass = true;
  try {
    await server.listen();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(`http://localhost:3201/labs/${slug}/art.html`);
    await page.evaluate(() => document.fonts.ready);

    for (const t of targets) {
      await freezeAt(page, t.time);
      const shot = await page.locator('#stage').screenshot();
      const targetPath = path.join(dir, 'targets', t.file);
      if (update) {
        fs.writeFileSync(targetPath, shot);
        console.log(`${t.name}: wrote targets/${t.file}`);
        continue;
      }
      const { match, diff } = scoreImages(shot, fs.readFileSync(targetPath));
      fs.mkdirSync(path.join(dir, '.art'), { recursive: true });
      fs.writeFileSync(path.join(dir, '.art', `diff-${t.name}.png`), diff);
      const pass = match >= passAt;
      allPass = allPass && pass;
      console.log(`${t.name}: ${pct(match)} (pass ≥ ${pct(passAt)}) ${pass ? 'PASS' : 'FAIL'}`);
    }
  } finally {
    await browser?.close();
    await server.close();
  }
  return allPass ? 0 : 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
      console.error(err.message);
      process.exit(1);
    },
  );
}
