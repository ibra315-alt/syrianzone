import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pageInk } from '../_lib/ink';
import type { Plan } from '../_lib/plan';
import City from './City';

const only = (points: number): Plan => ({ points: { economy: points }, subFiles: [] });

/** How far up the roof of the one building stands. */
const roof = (plan: Plan, beside?: Plan) =>
  Math.abs(Number(/sz-roof" style="transform:translateY\((-?[\d.]+)px\)/.exec(renderToStaticMarkup(<City plan={plan} beside={beside} ink={pageInk()} />))?.[1]));

describe('the street', () => {
  it('builds two streets that stand together to one scale', () => {
    const [mine, theirs] = [only(100), only(30)];
    const base = 16;
    expect((roof(theirs, mine) - base) / (roof(mine, theirs) - base)).toBeCloseTo(0.3, 5);
  });

  it('gives a street alone the full height it has', () => {
    expect(roof(only(30))).toBeGreaterThan(roof(only(30), only(100)));
  });
});
