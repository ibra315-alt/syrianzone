// A world is a fixed set of colours, so its contrast can be settled once: this
// reads every `.sz-world--<slug>` out of world.css and holds each pair that
// carries text to WCAG AA.
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GAME_APPS } from '@/Lib/gameApps';
import { contrastRatio, hslToHex } from '@/Lib/themeTokens.testing';
import { GAMES } from '../games';

const css = readFileSync(fileURLToPath(new URL('./world.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const WORLDS = [...css.matchAll(/\.sz-world--([\w-]+)\s*\{([^{}]*--world-ground:[^{}]*)\}/g)].map(([, slug, body]) => ({
  slug,
  colours: Object.fromEntries([...body.matchAll(/--world-([\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])),
}));

const READABLE = [
  ['ink', 'ground'], ['ink', 'glow'], ['ink', 'deep'], ['ink', 'raised'],
  ['soft', 'ground'], ['soft', 'deep'], ['soft', 'raised'],
  ['lamp', 'ground'], ['lamp', 'deep'], ['lamp', 'raised'],
  ['lamp-ink', 'lamp'],
];

describe('game worlds', () => {
  it('belong to games in the registry', () => {
    expect(WORLDS.length).toBeGreaterThan(0);
    const slugs = GAMES.map((game) => game.slug);
    for (const { slug } of WORLDS) expect(slugs).toContain(slug);
  });

  it.each(WORLDS)('$slug is readable in every pair of its colours', ({ colours }) => {
    for (const [text, behind] of READABLE) {
      expect(contrastRatio(colours[text], colours[behind]), `${text} on ${behind}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('give their colour to the phone app of the game', () => {
    expect(GAME_APPS.map((app) => app.slug).sort()).toEqual(WORLDS.map((world) => world.slug).sort());
    for (const { slug, color } of GAME_APPS) {
      const { deep } = WORLDS.find((world) => world.slug === slug)!.colours;
      expect(hslToHex(deep), slug).toBe(color);
    }
  });
});
