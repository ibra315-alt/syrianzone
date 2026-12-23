import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from './_lib/types';

const appCss = readFileSync(join(__dirname, '../../../css/app.css'), 'utf8');
const boardTile = readFileSync(join(__dirname, '_components/BoardTile.tsx'), 'utf8');

function block(selector: string): string {
  const start = appCss.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`app.css has no ${selector} block.`);
  return appCss.slice(start, appCss.indexOf('}', start) + 1);
}

function categoryToken(category: string): string | null {
  const rule = appCss.match(new RegExp(`\\[data-tile-category="${category}"\\]\\s*\\{\\s*--tile-accent:\\s*var\\((--[a-z0-9-]+)\\);\\s*\\}`));
  return rule ? rule[1] : null;
}

describe('board tile colours', () => {
  it('gives every gallery category but personal a colour from the theme\'s category palette', () => {
    for (const { id } of CATEGORIES) {
      const token = categoryToken(id);
      if (id === 'personal') {
        // personal tools keep the theme's own colour, the fallback below
        expect(token, id).toBeNull();
        continue;
      }
      expect(token, id).not.toBeNull();
      for (const theme of ['nili', 'nili-night', 'qashani', 'qashani-night', 'limestone', 'basalt']) {
        expect(block(`[data-theme="${theme}"]`), `${theme} ${token}`).toContain(`${token}:`);
      }
    }
  });

  it('falls back to the theme colour, and the border to the border token, where a theme has no palette', () => {
    const tile = appCss.match(/@utility sz-tile \{[^}]*\}/)?.[0] ?? '';
    const head = appCss.match(/@utility sz-tile-head \{[^}]*\}/)?.[0] ?? '';
    const chip = appCss.match(/@utility sz-tile-chip \{[^}]*\}/)?.[0] ?? '';

    // high contrast and the older themes have no category palette: their tiles
    // keep the exact border they had
    expect(tile).toContain('var(--tile-accent, var(--border))');
    expect(head).toContain('var(--tile-accent, var(--primary))');
    expect(chip).toContain('var(--tile-accent, var(--primary))');
  });

  it('marks each tile with its widget\'s category', () => {
    expect(boardTile).toContain('data-tile-category={def?.category}');
  });
});
