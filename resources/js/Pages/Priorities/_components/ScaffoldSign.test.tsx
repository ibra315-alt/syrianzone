import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DEPENDENCIES, TOPICS } from '../data';
import PlanNeeds from './PlanNeeds';
import SharedPlan from './SharedPlan';

const [waiting, { requires }] = Object.entries(DEPENDENCIES).find(([, { requires: first }]) => first.length === 1)!;
const points = Object.fromEntries(TOPICS.map((topic, i) => [topic.id, i === 0 ? 100 : 0]));

const mine = (subFiles: string[]) => renderToStaticMarkup(<PlanNeeds plan={{ points, subFiles }} onAdd={() => undefined} />);
const theirs = (subFiles: string[]) => renderToStaticMarkup(<SharedPlan plan={{ points, subFiles }} sky={null} onStart={() => undefined} />);
const signs = (subFiles: string[]) => [mine, theirs].map((list) => list(subFiles).match(/sz-scaffold/g)?.length ?? 0);

it('puts the scaffolding of the street beside the choice it stands for, until what it needs is chosen', () => {
  // Theirs is drawn with its street, which wears one too.
  expect(signs([waiting])).toEqual([1, 2]);
  expect(signs([waiting, ...requires])).toEqual([0, 0]);
});

it('says in words what the scaffolding in a friend\'s list shows', () => {
  expect(theirs([waiting])).toContain('ينقصه ما يجب أن يسبقه');
  expect(theirs([waiting, ...requires])).not.toContain('ينقصه ما يجب أن يسبقه');
});
