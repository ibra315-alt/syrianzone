import { useState } from 'react';
import { Card } from '@/Components/ui/card';
import { FilterChip } from '@/Components/ui/filter-chip';
import { cn } from '@/Lib/utils';
import { COMPARISONS, TOPICS } from '../data';
import { agreement, countPoints, isComplete, pointsOf, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';
import Rosette from './Rosette';

interface Other {
  id: string;
  title: string;
  plan: Plan;
}

const MODELS: Other[] = COMPARISONS.map(({ id, title, points }) => ({ id, title, plan: { points, subFiles: [] } }));

function Flower({ plan, name }: { plan: Plan; name: string }) {
  return (
    <figure className="min-w-0 text-center">
      <Rosette plan={plan} className="mx-auto w-full max-w-36" />
      <figcaption className="mt-2 text-sm font-bold leading-snug text-foreground">{name}</figcaption>
    </figure>
  );
}

/** The plan beside another: the one in the link they opened, or a model the site wrote. */
export default function PlanComparison({ plan, shared, className }: { plan: Plan; shared: Plan | null; className?: string }) {
  const others: Other[] = shared ? [{ id: 'shared', title: 'صاحب الرابط', plan: shared }, ...MODELS] : MODELS;
  const [chosenId, setChosenId] = useState(shared ? 'shared' : null);
  const other = others.find(({ id }) => id === chosenId);

  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <h2 id="priorities-compare" className="sz-display text-xl text-foreground">قارن مع</h2>
      <div role="group" aria-labelledby="priorities-compare" className="mt-3 flex flex-wrap gap-2">
        {others.map(({ id, title }) => (
          <FilterChip key={id} active={id === chosenId} onClick={() => setChosenId(id === chosenId ? null : id)}
            className="min-h-10 px-3.5 text-sm">
            {title}
          </FilterChip>
        ))}
      </div>

      {other && (
        <>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
            <Flower plan={plan} name="أنت" />
            <p className="text-center">
              {isComplete(plan) && (
                <>
                  <span className="sz-display block text-4xl leading-none tabular-nums text-foreground">{agreement(plan, other.plan)}%</span>
                  <span className="mt-1.5 block text-sm font-semibold text-muted-foreground">تطابق</span>
                </>
              )}
            </p>
            <Flower plan={other.plan} name={other.title} />
          </div>
          <table className="mt-6 w-full text-[15px]">
            <thead>
              <tr className="text-sm text-muted-foreground">
                <th scope="col" className="pb-2 text-start font-medium">الملف</th>
                <th scope="col" className="w-20 pb-2 text-center font-medium">أنت</th>
                <th scope="col" className="w-24 pb-2 text-center font-medium">{other.id === 'shared' ? other.title : 'النموذج'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {TOPICS.map((topic) => (
                <tr key={topic.id}>
                  <th scope="row" className="py-2.5 text-start font-semibold text-foreground">
                    <span className="me-2.5 inline-block size-2.5 rounded-[3px]" style={{ background: `hsl(${tileToken(topic.id)})` }} aria-hidden="true" />
                    {topic.shortName}
                  </th>
                  <td className="text-center font-bold tabular-nums text-foreground" aria-label={countPoints(pointsOf(plan, topic.id))}>{pointsOf(plan, topic.id)}</td>
                  <td className="text-center tabular-nums text-muted-foreground" aria-label={countPoints(pointsOf(other.plan, topic.id))}>{pointsOf(other.plan, topic.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
