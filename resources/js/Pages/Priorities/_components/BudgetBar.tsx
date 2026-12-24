import { ImageDown } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { BUDGET_LIMIT } from '../data';
import { countPoints, headline, remaining, type Plan } from '../_lib/plan';
import Rosette from './Rosette';

/**
 * The count that stays in sight on a phone, where the large rosette is below
 * the files. When the last point is spent it becomes the way to save the card.
 */
export default function BudgetBar({ plan, onSave }: { plan: Plan; onSave: () => void }) {
  const result = headline(plan);
  const left = remaining(plan);

  return (
    <div className="sticky top-[calc(var(--sz-navbar-h)+0.5rem)] z-20 flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-border bg-card/95 p-2.5 pe-3 shadow-sm backdrop-blur lg:hidden">
      <Rosette plan={plan} className="size-12 shrink-0" />
      <p className="min-w-0 flex-1 text-base font-bold leading-snug text-foreground">
        {result ? result.title : left === BUDGET_LIMIT ? 'معك 100 نقطة' : `${left === 1 || left === 2 || left > 10 ? 'بقيت' : 'بقي'} ${countPoints(left)}`}
      </p>
      {result && (
        <Button type="button" size="lg" className="shrink-0 px-4" onClick={onSave}>
          <ImageDown aria-hidden="true" />
          احفظ الصورة
        </Button>
      )}
    </div>
  );
}
