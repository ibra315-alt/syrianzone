/**
 * Reading lists on public pages use the brand bullet, the saffron Node square
 * (`sz-list-node` in app.css), not the browser's default disc. Admin tools and
 * numbered lists keep their own markers.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const JS_DIR = path.dirname(fileURLToPath(import.meta.url));
const PAGES_DIR = path.join(JS_DIR, 'Pages');
const APP_CSS = path.join(JS_DIR, '..', 'css', 'app.css');

function walkTsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'Admin' ? [] : walkTsx(full);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx') ? [full] : [];
  });
}

describe('brand list bullets', () => {
  it('public pages do not fall back to the default disc bullet', () => {
    const offenders = walkTsx(PAGES_DIR)
      .filter((file) => /\blist-disc\b/.test(readFileSync(file, 'utf8')))
      .map((file) => path.relative(JS_DIR, file).split(path.sep).join('/'));

    expect(offenders).toEqual([]);
  });

  it('app.css draws the bullet from the brand node token', () => {
    const css = readFileSync(APP_CSS, 'utf8');
    const rule = css.match(/@utility sz-list-node \{[\s\S]*?\n\}/)?.[0] ?? '';

    expect(rule).toContain('list-style: none');
    expect(rule).toContain('var(--color-sz-node)');
  });
});
