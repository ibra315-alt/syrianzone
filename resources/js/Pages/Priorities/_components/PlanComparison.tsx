import { useState } from 'react';
import { ImageDown } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { FilterChip } from '@/Components/ui/filter-chip';
import { cn } from '@/Lib/utils';
import { COMPARISONS, TOPICS } from '../data';
import { pageInk } from '../_lib/ink';
import { INVITER, agreement, countPoints, isComplete, pointsOf, type Plan } from '../_lib/plan';
import type { Sky } from '../_lib/sky';
import { tileToken } from '../_lib/tiles';
import TwinStreets from './TwinStreets';

interface Other {
  id: string;
  title: string;
  plan: Plan;
}

const MODELS: Other[] = COMPARISONS.map(({ id, title, points }) => ({ id, title, plan: { points, subFiles: [] } }));

interface Props {
  plan: Plan;
  /** The plan in the link they opened. */
  shared: Plan | null;
  sky: Sky | null;
  /** Saves their plan and the shared one as one picture. */
  onSave: () => void;
  className?: string;
}

/** The plan beside another: the one in the link they opened, or a model the site wrote. */
export default function PlanComparison({ plan, shared, sky, onSave, className }: Props) {
  const others: Other[] = shared ? [{ id: 'shared', title: INVITER, plan: shared }, ...MODELS] : MODELS;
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
          {isComplete(plan) && (
            <p className="mt-5 text-[15px] font-semibold text-muted-foreground">
              تطابق <span className="sz-display ms-1 text-3xl leading-none tabular-nums text-foreground">{agreement(plan, other.plan)}%</span>
            </p>
          )}
          <TwinStreets plans={[plan, other.plan]} sky={sky} ink={pageInk(sky?.phase)} className="sz-scene-live mt-3 rounded-xl" />
          <div className="mt-2.5 grid grid-cols-2 text-center text-sm font-bold leading-snug text-foreground">
            <p>أنت</p>
            <p>{other.title}</p>
          </div>
          <table className="mt-3 w-full text-[15px]">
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
          {other.id === 'shared' && isComplete(plan) && isComplete(other.plan) && (
            <Button type="button" size="lg" className="mt-4 w-full font-bold" onClick={onSave}>
              <ImageDown aria-hidden="true" />
              احفظ المدينتين في صورة
            </Button>
          )}
        </>
      )}
    </Card>
  );
}
