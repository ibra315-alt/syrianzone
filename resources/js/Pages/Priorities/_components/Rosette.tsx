import type { ReactNode } from 'react';
import { cn } from '@/Lib/utils';
import { TOPICS, type Topic } from '../data';
import { pointsOf, type Plan } from '../_lib/plan';
import { PIECES, ROSETTE_SIZE, assignPieces } from '../_lib/rosette';
import { tileToken } from '../_lib/tiles';

export interface RosetteInk {
  tile: (topicId: string) => string;
  /** A piece nobody has bought yet. */
  empty: string;
  /** The joints between pieces: the ground the rosette lies on. */
  joint: string;
  shade: string;
}

const PAGE_INK: RosetteInk = {
  tile: (topicId) => `hsl(${tileToken(topicId)})`,
  empty: 'hsl(var(--muted))',
  joint: 'hsl(var(--card))',
  shade: 'hsl(var(--foreground) / 0.12)',
};

const WHOLE = PIECES.map((piece) => piece.path).join(' ');
const SHADES = PIECES.map((piece) => piece.shade).join(' ');

const describe = (plan: Plan) =>
  TOPICS.filter((topic) => pointsOf(plan, topic.id) > 0)
    .map((topic) => `${topic.shortName} ${pointsOf(plan, topic.id)}`)
    .join('، ');

interface Props {
  plan: Plan;
  ink?: RosetteInk;
  className?: string;
  /** Hovering or tapping a file's pieces; null when the pointer leaves. */
  onPoint?: (topic: Topic | null) => void;
  pointed?: Topic | null;
  /** What sits in the heart. */
  children?: ReactNode;
}

/** A plan as 100 pieces of inlay, one to a point, each file in its own glaze. */
export default function Rosette({ plan, ink = PAGE_INK, className, onPoint, pointed = null, children }: Props) {
  const owners = assignPieces(TOPICS.map((topic) => [topic.id, pointsOf(plan, topic.id)] as const));

  return (
    <div className={cn('relative aspect-square', className)}>
      <svg viewBox={`0 0 ${ROSETTE_SIZE} ${ROSETTE_SIZE}`} role="img" aria-label={describe(plan) || 'لم توزَّع أي نقطة بعد'}
        className="block h-full w-full overflow-visible" xmlns="http://www.w3.org/2000/svg">
        <path d={WHOLE} fill={ink.empty} />
        {TOPICS.map((topic) => (
          <g key={topic.id} fill={ink.tile(topic.id)}
            className="transition-opacity duration-150"
            opacity={pointed && pointed.id !== topic.id ? 0.25 : 1}
            onPointerEnter={onPoint && (() => onPoint(topic))}
            onPointerLeave={onPoint && (() => onPoint(null))}>
            {PIECES.map((piece, i) => owners[i] === topic.id && (
              <path key={i} d={piece.path} className="sz-piece"
                style={{ '--ring': piece.ring, '--petal': piece.petal } as React.CSSProperties} />
            ))}
          </g>
        ))}
        <path d={SHADES} fill={ink.shade} pointerEvents="none" />
        <path d={WHOLE} fill="none" stroke={ink.joint} strokeWidth={1.5} strokeLinejoin="round" pointerEvents="none" />
      </svg>
      {children && (
        <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}
