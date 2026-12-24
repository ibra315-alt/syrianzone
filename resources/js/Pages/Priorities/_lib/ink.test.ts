import { describe, expect, it } from 'vitest';
import { contrastRatio, darkTokens, hslToHex, lightTokens } from '@/Lib/themeTokens.testing';
import { SHARE_SKY } from './ink';

const glazes = (tokens: Record<string, string>) => Object.entries(tokens).filter(([name]) => name.startsWith('--tile-'));

describe('the sky over the street', () => {
  it('is the same in the share image as on the page', () => {
    expect(SHARE_SKY.light).toEqual({ low: hslToHex(lightTokens['--sky-day-low']), far: hslToHex(lightTokens['--sky-day-far']) });
    expect(SHARE_SKY.dark).toEqual({ low: hslToHex(lightTokens['--sky-night-low']), far: hslToHex(lightTokens['--sky-night-far']) });
    expect(SHARE_SKY.sun).toBe(hslToHex(lightTokens['--sky-sun']));
    expect(SHARE_SKY.moon).toBe(hslToHex(lightTokens['--sky-moon']));
    expect(SHARE_SKY.lamp).toBe(hslToHex(lightTokens['--sky-lamp']));
  });

  // By day the rosette lies on the card, which tiles.test.ts covers in every theme.
  it('lets every glaze of the rosette stand out from it at dusk and at night', () => {
    expect(glazes(lightTokens)).toHaveLength(6);
    for (const [name, glaze] of glazes(lightTokens)) {
      expect(contrastRatio(glaze, lightTokens['--sky-dusk-top']), name).toBeGreaterThanOrEqual(3);
    }
    for (const [name, glaze] of glazes(darkTokens)) {
      expect(contrastRatio(glaze, darkTokens['--sky-dusk-top']), name).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(glaze, lightTokens['--sky-night-top']), name).toBeGreaterThanOrEqual(3);
    }
  });
});
