import fs from 'node:fs';
import path from 'node:path';

export function resolveLab(arg, root = process.cwd()) {
  const labsDir = path.join(root, 'labs');
  const slugs = fs.existsSync(labsDir)
    ? fs.readdirSync(labsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];
  const last = String(arg).trim().split(/[\\/]+/).filter(Boolean).pop() ?? '';
  const num = last.match(/^(\d+)/)?.[1];
  const prefix = num === undefined ? null : num.padStart(2, '0');
  const slug = prefix === null ? undefined : slugs.find((s) => s.slice(0, 2) === prefix && (s.length === 2 || s[2] === '-'));
  if (!slug) {
    throw new Error(`unknown lab "${arg}". Available: ${slugs.sort().join(', ') || '(none)'}`);
  }
  return { dir: path.join(labsDir, slug), slug };
}
