import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scoreImages, loadTargets } from '../score-art.js';
import { resolveLab } from '../lab-path.js';

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (name) => fs.readFileSync(path.join(fixtures, name));

function tempRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'playground-'));
  fs.mkdirSync(path.join(root, 'labs', '01-type-themes'), { recursive: true });
  return root;
}

test('identical images score 1', () => {
  expect(scoreImages(read('red.png'), read('red-copy.png')).match).toBe(1);
});

test('half-different image scores 0.5', () => {
  expect(scoreImages(read('half.png'), read('red.png')).match).toBe(0.5);
});

test('size mismatch throws with both sizes', () => {
  expect(() => scoreImages(read('red.png'), read('wrong-size.png'))).toThrow(/10x10.*12x10/);
});

test('resolveLab accepts 1, 01 and labs/01', () => {
  const root = tempRoot();
  for (const arg of ['1', '01', 'labs/01', 'labs\\01', 'labs/01-type-themes']) {
    expect(resolveLab(arg, root).slug).toBe('01-type-themes');
  }
  expect(resolveLab('1', root).dir).toBe(path.join(root, 'labs', '01-type-themes'));
});

test('resolveLab rejects unknown lab listing available ones', () => {
  const root = tempRoot();
  expect(() => resolveLab('99', root)).toThrow(/01-type-themes/);
});

test('loadTargets applies defaults', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-'));
  fs.mkdirSync(path.join(dir, 'targets'));
  fs.writeFileSync(
    path.join(dir, 'targets', 'targets.json'),
    JSON.stringify({ width: 800, height: 600, targets: [{ name: 'a', file: 'a.png' }] }),
  );
  const t = loadTargets(dir);
  expect(t.passAt).toBe(0.97);
  expect(t.targets[0].time).toBeNull();
  expect(t.width).toBe(800);
});

test('--update refuses to run on main', () => {
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
  test.skip(branch !== 'main', 'only meaningful on main');
  const cli = fileURLToPath(new URL('../score-art.js', import.meta.url));
  const r = spawnSync(process.execPath, [cli, '01', '--update'], { encoding: 'utf8' });
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('targets are rendered on the solutions branch');
});
