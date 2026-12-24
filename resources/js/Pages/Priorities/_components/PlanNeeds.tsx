import { useRef } from 'react';
import { Check, Plus } from 'lucide-react';
import { Card } from '@/Components/ui/card';
import { cn } from '@/Lib/utils';
import { needs, tangle, type Need, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';

function NeedRow({ need, onAdd }: { need: Need; onAdd: (id: string) => void }) {
  const row = useRef<HTMLLIElement>(null);
  // The button goes once pressed: focus stays with the row it changed.
  const add = (id: string) => {
    row.current?.focus();
    onAdd(id);
  };

  return (
    <li ref={row} tabIndex={-1} className="py-3.5 first:pt-0 last:pb-0">
      <p className="flex items-start gap-2.5 text-[15px] font-bold leading-snug text-foreground">
        <span className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ background: `hsl(${tileToken(need.topic.id)})` }} aria-hidden="true" />
        {need.sub.name}
      </p>
      {need.missing.length > 0 && (
        <div className="ps-5">
          <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">{need.warning}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {need.missing.map((sub) => (
              <button key={sub.id} type="button" onClick={() => add(sub.id)} aria-label={`أضف ${sub.name}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-foreground/35 px-3.5 py-1.5 text-start text-[13px] font-semibold leading-snug text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {need.dependent && need.missing.length === 0 && (
        <p className="mt-1 flex items-center gap-1.5 ps-5 text-sm text-muted-foreground">
          <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
          اخترت ما يجب أن يسبقه
        </p>
      )}
    </li>
  );
}

const tangleColor = (value: number) => (value >= 70 ? 'text-destructive' : value >= 35 ? 'text-warning' : 'text-success');

/** The chosen sub-files, and one press to add what each needs first. */
export default function PlanNeeds({ plan, onAdd, className }: { plan: Plan; onAdd: (id: string) => void; className?: string }) {
  const { value, label, explanation } = tangle(plan);

  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="sz-display text-xl text-foreground">تشابك خطتك</h2>
        <p className={cn('text-[15px] font-bold', tangleColor(value))}>{label}</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{explanation}</p>
      <ul className="mt-4 divide-y divide-border border-t border-border pt-4">
        {needs(plan).map((need) => <NeedRow key={need.sub.id} need={need} onAdd={onAdd} />)}
      </ul>
    </Card>
  );
}
