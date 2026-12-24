import type { ReactNode } from 'react';
import { TOPICS } from '../data';
import { STEP, pointsOf, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';

const WIDTH = 400;
const HEIGHT = 132;
const GROUND = 125;
const LOT = 62;
const BODY = 50;
const BASE = 16;
const TALLEST = 74;

export interface CityInk {
  tile: (topicId: string) => string;
  light: string;
  shade: string;
  plot: string;
  ground: string;
}

const PAGE_INK: CityInk = {
  tile: (topicId) => `hsl(${tileToken(topicId)})`,
  light: 'hsl(var(--card))',
  shade: 'hsl(var(--foreground) / 0.14)',
  plot: 'hsl(var(--muted-foreground) / 0.25)',
  ground: 'hsl(var(--foreground) / 0.75)',
};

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

function Building({ id, points, floor, x, ink }: { id: string; points: number; floor: number; x: number; ink: CityInk }) {
  const floors = Math.ceil(points / STEP);
  const top = -(BASE + floors * floor);

  if (points === 0) return <rect x={x} y={GROUND - 4} width={BODY} height={4} rx={1} fill={ink.plot} />;
  return (
    <g transform={`translate(${x} ${GROUND})`} fill={ink.tile(id)} className="sz-building">
      <rect y={-BASE} width={BODY} height={BASE} />
      {Array.from({ length: floors }, (_, i) => {
        const y = -(BASE + (i + 1) * floor);
        return (
          <g key={i} className="sz-floor" style={{ '--floor': i } as React.CSSProperties}>
            <rect y={y} width={BODY} height={floor + 0.4} />
            {[7, 17.5, 28, 38.5].map((wx) => (
              <rect key={wx} x={wx} y={y + floor * 0.3} width={4.5} height={floor * 0.5} rx={0.8} fill={ink.light} opacity={0.85} />
            ))}
          </g>
        );
      })}
      <g className="sz-roof" style={{ transform: `translateY(${top}px)` }}>{ROOFS[id]}</g>
      <path d={DOORS[id]} fill={ink.light} opacity={0.9} />
      <path d={`M${BODY / 2} 0 V${top} h${BODY / 2} V0 Z`} fill={ink.shade} />
    </g>
  );
}

/** The plan as a street: one building to a file, one floor to five points. Its numbers are in the rows. */
export default function City({ plan, ink = PAGE_INK, className }: { plan: Plan; ink?: CityInk; className?: string }) {
  const most = Math.max(1, ...TOPICS.map((topic) => Math.ceil(pointsOf(plan, topic.id) / STEP)));
  const floor = Math.min(11, TALLEST / most);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      {TOPICS.map((topic, i) => (
        <Building key={topic.id} id={topic.id} points={pointsOf(plan, topic.id)} floor={floor} ink={ink} x={WIDTH - 20 - BODY - i * LOT} />
      ))}
      <rect y={GROUND} x={6} width={WIDTH - 12} height={2.5} rx={1.25} fill={ink.ground} />
    </svg>
  );
}
