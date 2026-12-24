import { ImageDown } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { BUDGET_LIMIT } from '../data';
import { pageInk } from '../_lib/ink';
import { countPoints, headline, remaining, type Plan } from '../_lib/plan';
import City from './City';
import Rosette from './Rosette';

/**
 * The count that stays in sight on a phone, and the street growing beside it,
 * where the large one is below the files. When the last point is spent it
 * becomes the way to save the card.
 */
export default function BudgetBar({ plan, onSave }: { plan: Plan; onSave: () => void }) {
  const result = headline(plan);
  const left = remaining(plan);

  return (
    <div className="sticky top-[calc(var(--sz-navbar-h)+0.5rem)] z-20 flex min-h-[4.25rem] items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card/95 p-2.5 pe-3 shadow-sm backdrop-blur lg:hidden">
      {result && <Rosette plan={plan} className="size-12 shrink-0" />}
      <p className="min-w-0 flex-1 text-base font-bold leading-snug text-foreground">
        {result ? result.title : left === BUDGET_LIMIT ? 'معك 100 نقطة' : `${left === 1 || left === 2 || left > 10 ? 'بقيت' : 'بقي'} ${countPoints(left)}`}
      </p>
      {result ? (
        <Button type="button" size="lg" className="shrink-0 px-4" onClick={onSave}>
          <ImageDown aria-hidden="true" />
          <span className="max-[22.5rem]:sr-only">احفظ الصورة</span>
        </Button>
      ) : (
        <div className="sz-scene-live -mb-2.5 w-1/2 max-w-40 shrink-0 self-end">
          <City plan={plan} ink={pageInk()} />
        </div>
      )}
    </div>
  );
}
