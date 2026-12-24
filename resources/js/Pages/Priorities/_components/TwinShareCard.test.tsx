import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { TOPICS } from '../data';
import type { Plan } from '../_lib/plan';
import TwinShareCard from './TwinShareCard';

const plan = (values: number[]): Plan => ({ points: Object.fromEntries(TOPICS.map((topic, i) => [topic.id, values[i]])), subFiles: [] });
const [mine, theirs] = [[31, 19, 17, 14, 12, 7], [9, 36, 23, 16, 11, 5]];

it.each(['story', 'square'] as const)('gives the points of both plans in the %s picture', (format) => {
  const card = renderToStaticMarkup(<TwinShareCard mine={plan(mine)} theirs={plan(theirs)} moonAngle={0} themeId="nili" format={format} />);
  for (const points of [...mine, ...theirs]) expect(card).toContain(`>${points}<`);
});
