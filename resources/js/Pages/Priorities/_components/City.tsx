import type { ReactNode } from 'react';
import { TOPICS } from '../data';
import type { SceneInk } from '../_lib/ink';
import { STEP, pointsOf, unready, type Plan } from '../_lib/plan';
import Landmark from './Landmark';

const WIDTH = 400;
const GROUND = 156;
const LOT = 62;
const BODY = 50;
const BASE = 16;
const TALLEST = 74;

const arch = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y} v${-(h - w / 2)} a${w / 2} ${w / 2} 0 0 1 ${w} 0 v${h - w / 2} Z`;

/** The roof that tells each building apart, drawn upwards from its own floor line (y = 0). */
const ROOFS: Record<string, ReactNode> = {
  // The covered market: three low vaults.
  economy: [2, 18, 34].map((x) => <path key={x} d={`M${x} 0 a7 8 0 0 1 14 0 Z`} />),
  // The courthouse: a pediment on its cornice.
  justice: <><path d="M-2 0 h54 v-4 h-54 Z" /><path d="M0 -5 L25 -19 L50 -5 Z" /></>,
  // Homes: a parapet, the water tank and the stair room.
  housing: <><path d="M-1 0 h52 v-3 h-52 Z" /><path d="M7 -3 v-9 h12 v9 Z" /><path d="M32 -3 v-4 h1.6 v4 Z M39 -3 v-4 h1.6 v4 Z" /><rect x={30} y={-14} width={13} height={7.5} rx={2} /></>,
  // The citadel: battlements.
  security: <path d="M-2 0 v-11 h8 v5 h6.5 v-5 h8 v5 h9 v-5 h8 v5 h6.5 v-5 h8 v11 Z" />,
  // The assembly: a dome on its drum.
  politics: <><path d="M9 0 v-5 h32 v5 Z" /><path d="M11 -5.5 a14 15 0 0 1 28 0 Z" /><path d="M24.2 -20 h1.6 v-8 h-1.6 Z" /></>,
  // The exchange: a mast and its signal.
  digital: <><path d="M10 0 v-5 h30 v5 Z" /><path d="M24 -5 h2 v-24 h-2 Z M18.5 -5 L25 -19 L31.5 -5 h-2 L25 -14.5 L20.5 -5 Z" /><circle cx={25} cy={-30} r={2.6} /></>,
};

/** What stands at street level. */
const DOORS: Record<string, string> = {
  economy: [4, 19, 34].map((x) => arch(x, 0, 12, 13)).join(' '),
  justice: [5, 14.5, 24, 33.5, 43].map((x) => `M${x} 0 v-13 h2.5 v13 Z`).join(' '),
  housing: `${arch(20, 0, 10, 12)} M6 -4 v-7 h7 v7 Z M37 -4 v-7 h7 v7 Z`,
  security: arch(17, 0, 16, 14),
  politics: [5, 19, 33].map((x) => arch(x, 0, 12, 13)).join(' '),
  digital: 'M5 0 v-11 h18 v11 Z M27 0 v-11 h18 v11 Z',
};

/** The same windows stay lit from one minute to the next, and no two buildings alike. */
const isLit = (id: string, floor: number, window: number, inTen: number) =>
  (id.charCodeAt(0) * 3 + floor * 7 + window * window * 5 + floor * window) % 10 < inTen;

/** Poles, planks and a brace around work that cannot open yet. */
function Scaffold({ height, ink }: { height: number; ink: SceneInk }) {
  const poles = [-4.5, 14.5, 35.5, 54.5];
  const planks = Array.from({ length: Math.floor(height / 13) }, (_, i) => -(i + 1) * 13);
  return (
    <g className="sz-scaffold" fill="none" stroke={ink.line} strokeWidth={1.1} strokeLinecap="round" opacity={0.7}>
      <path d={poles.map((x) => `M${x} 0 V${-height - 5}`).join(' ')} />
      <path d={planks.map((y) => `M-7 ${y} H57`).join(' ')} strokeWidth={1.8} />
      <path d={planks.map((y, i) => (i % 2 ? `M-4.5 ${y + 13} L14.5 ${y} M35.5 ${y + 13} L54.5 ${y}` : `M14.5 ${y + 13} L-4.5 ${y} M54.5 ${y + 13} L35.5 ${y}`)).join(' ')} strokeWidth={0.7} />
    </g>
  );
}

function Building({ id, floors, floor, ink }: { id: string; floors: number; floor: number; ink: SceneInk }) {
  const top = -(BASE + floors * floor);

  return (
    <g fill={ink.tile(id)}>
      <rect y={-BASE} width={BODY} height={BASE} />
      {Array.from({ length: floors }, (_, i) => {
        const y = -(BASE + (i + 1) * floor);
        return (
          <g key={i} className="sz-floor">
            <rect y={y} width={BODY} height={floor + 0.4} />
            {[7, 17.5, 28, 38.5].map((x, window) => (
              <rect key={x} x={x} y={y + floor * 0.3} width={4.5} height={floor * 0.5} rx={0.8}
                fill={isLit(id, i, window, ink.lampsInTen) ? ink.lamp : ink.window} />
            ))}
          </g>
        );
      })}
      <g className="sz-roof" style={{ transform: `translateY(${top}px)` }}>{ROOFS[id]}</g>
      <path d={DOORS[id]} fill={ink.lampsInTen > 0 ? ink.lamp : ink.window} />
      <path d={`M${BODY / 2} 0 V${top} h${BODY / 2} V0 Z`} fill={ink.shade} />
    </g>
  );
}

const floorsIn = (plan: Plan, id: string) => Math.ceil(pointsOf(plan, id) / STEP);

interface Props {
  plan: Plan;
  ink: SceneInk;
  /** The plan of the street next to it: both then build to one scale. */
  beside?: Plan;
  className?: string;
}

/**
 * The plan as a street: one building to a file, one floor to five points, in
 * scaffolding while something it needs is missing. The rows say the same in words.
 */
export default function City({ plan, ink, beside = plan, className }: Props) {
  const floorsOf = (id: string) => floorsIn(plan, id);
  const floor = Math.min(11, TALLEST / Math.max(1, ...TOPICS.map(({ id }) => Math.max(floorsOf(id), floorsIn(beside, id)))));
  const waiting = unready(plan);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${GROUND + 3}`} className={className} style={{ display: 'block', width: '100%' }} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <g transform={`translate(${WIDTH / 2} ${GROUND})`}>
        <path d="M-200 0 V-20 C-150 -38 -90 -12 -20 -22 S110 -42 200 -18 V0 Z" fill={ink.far} opacity={0.45} />
        {plan.governorate && <Landmark governorate={plan.governorate} ink={ink} />}
      </g>
      {TOPICS.map((topic, i) => {
        const floors = floorsOf(topic.id);
        return (
          <g key={topic.id} transform={`translate(${WIDTH - 20 - BODY - i * LOT} ${GROUND})`}>
            {floors > 0
              ? <Building id={topic.id} floors={floors} floor={floor} ink={ink} />
              : <rect y={-4} width={BODY} height={4} rx={1} fill={ink.line} opacity={0.3} />}
            {waiting.has(topic.id) && <Scaffold height={floors > 0 ? BASE + floors * floor : 26} ink={ink} />}
          </g>
        );
      })}
      <rect y={GROUND} width={WIDTH} height={3} fill={ink.line} opacity={0.8} />
    </svg>
  );
}
