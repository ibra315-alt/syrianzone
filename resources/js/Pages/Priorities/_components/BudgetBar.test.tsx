import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Plan } from '../_lib/plan';
import BudgetBar from './BudgetBar';

const bar = (points: Plan['points']) => renderToStaticMarkup(<BudgetBar plan={{ points, subFiles: [] }} onSave={() => undefined} />);

describe('the bar that stays in sight on a phone', () => {
  it('shows the street being built while there are points to spend', () => {
    const building = bar({ economy: 40, justice: 10 });
    expect(building.match(/sz-roof/g)).toHaveLength(2);
    expect(building).toContain('بقيت 50 نقطة');
    expect(building).not.toContain('احفظ الصورة');
  });

  it('puts the finished rosette and the save button in its place', () => {
    const finished = bar({ economy: 60, justice: 40 });
    expect(finished).not.toContain('sz-roof');
    expect(finished).toContain('sz-piece');
    expect(finished).toContain('احفظ الصورة');
  });
});
