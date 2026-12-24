import type { ReactNode } from 'react';
import { cn } from '@/Lib/utils';
import { TOPICS, type Topic } from '../data';
import { pageInk, type SceneInk } from '../_lib/ink';
import { pointsOf, type Plan } from '../_lib/plan';
import { PIECES, ROSETTE_SIZE, assignPieces, markPlaces } from '../_lib/rosette';
import { TOPIC_ICONS } from './topicIcons';

const WHOLE = PIECES.map((piece) => piece.path).join(' ');
const SHADES = PIECES.map((piece) => piece.shade).join(' ');

const MARK = 14;

const describe = (plan: Plan) =>
  TOPICS.filter((topic) => pointsOf(plan, topic.id) > 0)
    .map((topic) => `${topic.shortName} ${pointsOf(plan, topic.id)}`)
    .join('، ');

interface Props {
  plan: Plan;
  ink?: SceneInk;
  className?: string;
  /** Hovering or tapping a file's pieces; null when the pointer leaves. */
  onPoint?: (topic: Topic | null) => void;
  pointed?: Topic | null;
  /** Sets each file's icon on its pieces, where the rosette is large enough to read it. */
  marked?: boolean;
  /** What sits in the heart. */
  children?: ReactNode;
}

/** A plan as 100 pieces of inlay, one to a point, each file in its own glaze. */
export default function Rosette({ plan, ink = pageInk(), className, onPoint, pointed = null, marked = false, children }: Props) {
  const points = TOPICS.map((topic) => [topic.id, pointsOf(plan, topic.id)] as const);
  const owners = assignPieces(points);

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
        <path d={WHOLE} fill="none" stroke={ink.ground} strokeWidth={1.5} strokeLinejoin="round" pointerEvents="none" />
        {marked && markPlaces(points).map(({ id, x, y }) => {
          const Icon = TOPIC_ICONS[id];
          return (
            <g key={id} pointerEvents="none">
              <circle cx={x} cy={y} r={MARK * 0.82} fill={ink.ground} />
              <Icon x={x - MARK / 2} y={y - MARK / 2} width={MARK} height={MARK} color={ink.tile(id)} strokeWidth={2.4} />
            </g>
          );
        })}
      </svg>
      {children && (
        <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}
