import { describe, expect, it } from 'vitest';
import themes from '../../../../data/themes.json';
import { contrastRatio, darkTokens, hslToHex, hslToRgb, lightTokens, themeTokens } from '@/Lib/themeTokens.testing';
import { SHARE_TILES } from './tiles';

const names = Object.keys(SHARE_TILES.light) as Array<keyof typeof SHARE_TILES.light>;

describe('the six glazes', () => {
  it('are the same in the share image as on the page', () => {
    for (const name of names) {
      expect(hslToHex(lightTokens[`--tile-${name}`])).toBe(SHARE_TILES.light[name]);
      expect(hslToHex(darkTokens[`--tile-${name}`])).toBe(SHARE_TILES.dark[name]);
    }
  });

  it('stand out from the card in every theme', () => {
    for (const theme of themes.themes.filter((entry) => entry.id !== 'system')) {
      const tokens = themeTokens(theme.id, theme.isDark);
      for (const name of names) {
        const ratio = contrastRatio(hslToRgb(tokens[`--tile-${name}`]), hslToRgb(tokens['--card']));
        expect(ratio, `${name} on ${theme.id}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
