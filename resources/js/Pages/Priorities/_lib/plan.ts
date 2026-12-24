import { GOVERNORATES } from '@/Domain/geography/governorates';
import { formatArabicCount } from '@/Lib/arabicCount';
import {
  BUDGET_LIMIT, COMPLEXITY, DEPENDENCIES, MAX_SUBFILES_CHECKED, TOPICS, complexityLevel, type SubFile, type Topic,
} from '../data';
import { decodeShareState, encodeShareState, type SharedPriorities } from '../shareState';

/** What a person chose: points for each file, the sub-files that matter most, and their governorate. */
export type Plan = SharedPriorities;

/** Whoever sent the link that is open. */
export const INVITER = 'صاحب الدعوة';

export const EMPTY_PLAN: Plan = { points: {}, subFiles: [] };

/** One press of + or −: a whole petal of the rosette. */
export const STEP = 5;

const KNOWN = {
  topics: TOPICS.map((topic) => topic.id),
  subFiles: TOPICS.flatMap((topic) => topic.subFiles.map((sub) => sub.id)),
  governorates: GOVERNORATES.map(({ id }) => id),
  budget: BUDGET_LIMIT,
  maxSubFiles: MAX_SUBFILES_CHECKED,
};

export const countPoints = (count: number): string =>
  formatArabicCount(count, { one: 'نقطة واحدة', two: 'نقطتان', few: 'نقاط', many: 'نقطة' });

export const pointsOf = (plan: Plan, id: string): number => plan.points[id] ?? 0;

export const remaining = (plan: Plan): number =>
  BUDGET_LIMIT - TOPICS.reduce((sum, topic) => sum + pointsOf(plan, topic.id), 0);

export const isComplete = (plan: Plan): boolean => remaining(plan) === 0;

export const isEmpty = (plan: Plan): boolean => remaining(plan) === BUDGET_LIMIT && plan.subFiles.length === 0;

/** Sets a file's points, stopping at what the other files left. */
export function withPoints(plan: Plan, id: string, value: number): Plan {
  const most = remaining(plan) + pointsOf(plan, id);
  return { ...plan, points: { ...plan.points, [id]: Math.max(0, Math.min(value, most)) } };
}

/** Moves a file to the next multiple of five, or as far as the budget allows. */
export function stepped(plan: Plan, id: string, direction: 1 | -1): Plan {
  const now = pointsOf(plan, id) / STEP;
  const next = direction === 1 ? Math.floor(now) + 1 : Math.ceil(now) - 1;
  return withPoints(plan, id, next * STEP);
}

/** Chooses or drops a sub-file. A full list comes back unchanged. */
export function toggledSubFile(plan: Plan, id: string): Plan {
  if (plan.subFiles.includes(id)) return { ...plan, subFiles: plan.subFiles.filter((other) => other !== id) };
  if (plan.subFiles.length >= MAX_SUBFILES_CHECKED) return plan;
  return { ...plan, subFiles: [...plan.subFiles, id] };
}

/** The file with the most points, or every file that shares the lead. */
export function leaders(plan: Plan): Topic[] {
  const most = Math.max(...TOPICS.map((topic) => pointsOf(plan, topic.id)));
  return most === 0 ? [] : TOPICS.filter((topic) => pointsOf(plan, topic.id) === most);
}

export interface Headline {
  title: string;
  desc: string;
  leaders: Topic[];
}

/** What a finished plan is called: its leading file's persona, or the files that tie. */
export function headline(plan: Plan): Headline | null {
  if (!isComplete(plan)) return null;
  const first = leaders(plan);
  if (first.length === 1) return { title: first[0].persona.title, desc: first[0].persona.desc, leaders: first };
  return {
    title: `${first.map((topic) => topic.shortName).join(' و')} أولاً`,
    desc: `تساوت أولوياتك: ${countPoints(pointsOf(plan, first[0].id))} لكلٍّ ${first.length === 2 ? 'منهما' : 'منها'}.`,
    leaders: first,
  };
}

const SUB_FILES = new Map(TOPICS.flatMap((topic) => topic.subFiles.map((sub) => [sub.id, { sub, topic }] as const)));

export interface Need {
  sub: SubFile;
  topic: Topic;
  /** Whether it needs other sub-files at all. */
  dependent: boolean;
  /** Those of them not chosen yet. */
  missing: SubFile[];
  warning: string;
}

/** Each chosen sub-file with what has to come before it. */
export function needs(plan: Plan): Need[] {
  return plan.subFiles.flatMap((id) => {
    const found = SUB_FILES.get(id);
    if (!found) return [];
    const dependency = DEPENDENCIES[id];
    const missing = (dependency?.requires ?? []).filter((required) => !plan.subFiles.includes(required));
    return [{
      ...found,
      dependent: dependency !== undefined,
      missing: missing.flatMap((required) => SUB_FILES.get(required)?.sub ?? []),
      warning: dependency?.warning ?? '',
    }];
  });
}

/** The files that hold a sub-file still waiting for one that must come first. */
export const unready = (plan: Plan): Set<string> =>
  new Set(needs(plan).filter((need) => need.missing.length > 0).map((need) => need.topic.id));

/** How tangled the chosen sub-files are, from 0 to 100, and what that means. */
export function tangle(plan: Plan): { value: number; label: string; explanation: string } {
  if (plan.subFiles.length === 0) return { value: COMPLEXITY.base, ...COMPLEXITY.empty };
  const dependent = needs(plan).filter((need) => need.dependent).length;
  const value = Math.min(
    100,
    COMPLEXITY.base + plan.subFiles.length * COMPLEXITY.per_sub_file + dependent * COMPLEXITY.per_dependency,
  );
  const { label, explanation } = complexityLevel(value);
  return { value, label, explanation };
}

/** The points two plans gave to the same files, out of 100. */
export const agreement = (a: Plan, b: Plan): number =>
  TOPICS.reduce((sum, topic) => sum + Math.min(pointsOf(a, topic.id), pointsOf(b, topic.id)), 0);

export const encodePlan = (plan: Plan): string =>
  encodeShareState({ ...plan, points: Object.fromEntries(TOPICS.map((topic) => [topic.id, pointsOf(plan, topic.id)])) });

/** A plan from a link or this device. Null when it is not one, or holds nothing. */
export function decodePlan(state: string): Plan | null {
  const plan = decodeShareState(state, KNOWN);
  return plan && !(isEmpty(plan) && !plan.governorate) ? plan : null;
}

/** The same choices, wherever their owner has since said they are from. */
export const isSamePlan = (a: Plan, b: Plan): boolean =>
  encodePlan({ ...a, governorate: undefined }) === encodePlan({ ...b, governorate: undefined });

/** The files that got points, the most first. */
export const ranked = (plan: Plan): Topic[] =>
  TOPICS.filter((topic) => pointsOf(plan, topic.id) > 0)
    .toSorted((a, b) => pointsOf(plan, b.id) - pointsOf(plan, a.id));

/** A finished plan as text to paste. */
export function planText(plan: Plan, url: string): string {
  const top = ranked(plan).slice(0, 3).map((topic, i) => `${i + 1}. ${topic.name}: ${pointsOf(plan, topic.id)}%`);
  const chosen = needs(plan).map((need) => `- ${need.sub.name}`);
  return [
    `أولوياتي لسوريا: ${headline(plan)?.title ?? ''}`,
    '',
    ...top,
    ...(chosen.length > 0 ? ['', 'الأكثر إلحاحاً عندي:', ...chosen] : []),
    '',
    'رتّب أولوياتك وقارنها بأولوياتي:',
    url,
  ].join('\n');
}
