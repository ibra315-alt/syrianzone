import React from 'react';
import { points, signedPoints } from '../../_lib/points';

interface DealScoresProps {
  /** `brought` is null when no deal has just ended. */
  rows: { name: string; brought: number | null; total: number }[];
}

/** What a deal did to each side: the points it brought, and where they stand now. */
export default function DealScores({ rows }: DealScoresProps): React.ReactElement {
  const best = Math.max(...rows.map((row) => row.total));
  return (
    <dl className={rows.length > 2 ? 'sz-scores sz-scores--alone' : 'sz-scores'}>
      {rows.map(({ name, brought, total }) => (
        <div key={name} className={total === best ? 'sz-scores__side sz-scores__side--first' : 'sz-scores__side'}>
          <dt dir="auto">{name}</dt>
          {brought !== null && (
            <dd className="sz-scores__points">
              <bdi dir="ltr">{signedPoints(brought)}</bdi>
            </dd>
          )}
          <dd className="sz-scores__total">
            <span className="sr-only">المجموع </span>
            <bdi dir="ltr">{points(total)}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}
