import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('./priorities.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** html2canvas draws a fresh copy of the card, in which every animation is back at its first, empty frame. */
it('moves only what stands on the page, never what is saved as a picture', () => {
  const moving = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , body]) => /animation(-delay)?:/.test(body)).map(([, selector]) => selector.trim());
  expect(moving.length).toBeGreaterThan(5);
  for (const selector of moving.flatMap((list) => list.split(','))) expect(selector.trim()).toMatch(/^\.sz-(scene-live|star-rise)\b/);
});
