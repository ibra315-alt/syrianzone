/**
 * Headings balance their lines and paragraphs wrap "pretty", so long Arabic
 * text never leaves one word (or a year, or the second half of a name) alone
 * on its last line.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const APP_CSS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'css', 'app.css');
const css = readFileSync(APP_CSS, 'utf8');

describe('text line wrap', () => {
  it('the base heading rule balances its lines', () => {
    const rule = css.match(/\n\s*h1, h2, h3 \{[^}]*\}/)?.[0] ?? '';

    expect(rule).toContain('font-family');
    expect(rule).toContain('text-wrap-style: balance');
  });

  it('the base paragraph rule avoids a lone last word', () => {
    const rule = css.match(/\n\s*p \{[^}]*\}/)?.[0] ?? '';

    expect(rule).toContain('text-wrap-style: pretty');
  });
});
