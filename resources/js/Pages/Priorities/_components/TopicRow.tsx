import { useId, useState } from 'react';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { formatArabicCount } from '@/Lib/arabicCount';
import { cn } from '@/Lib/utils';
import { BUDGET_LIMIT, type Topic } from '../data';
import { countPoints, pointsOf, remaining, stepped, withPoints, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';
import { TOPIC_ICONS } from './topicIcons';

interface Props {
  topic: Topic;
  plan: Plan;
  onChange: (next: (plan: Plan) => Plan) => void;
  onToggleSubFile: (id: string) => void;
}

const CHOSEN = { one: 'اخترت ملفاً فرعياً', two: 'اخترت ملفين فرعيين', few: 'ملفات فرعية مختارة', many: 'ملفاً فرعياً مختاراً' };

// Stays focusable at its limit, so the keyboard keeps its place.
const STEP_BUTTON = 'size-11 shrink-0 rounded-full bg-muted/60 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:size-10';

/** One file: its points, and folded under its name the sub-files to choose from. */
export default function TopicRow({ topic, plan, onChange, onToggleSubFile }: Props) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const Icon = TOPIC_ICONS[topic.id];
  const points = pointsOf(plan, topic.id);
  const chosen = topic.subFiles.filter((sub) => plan.subFiles.includes(sub.id)).length;

  return (
    <li className="py-4 first:pt-0 last:pb-0" style={{ '--tile': tileToken(topic.id) } as React.CSSProperties}>
      <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,18.5rem)] sm:items-center">
        <h3>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={detailsId}
            className="group flex w-full items-center gap-3 rounded-lg text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[hsl(var(--tile)/0.12)] text-[hsl(var(--tile))]">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold leading-snug text-foreground">{topic.name}</span>
              <span className={cn('mt-0.5 flex items-center gap-1 text-[13px] font-medium group-hover:text-foreground',
                chosen > 0 ? 'text-foreground' : 'text-muted-foreground')}>
                {chosen > 0 ? formatArabicCount(chosen, CHOSEN) : 'اختر ملفات فرعية'}
                <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
              </span>
            </span>
          </button>
        </h3>

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="icon" className={STEP_BUTTON}
            aria-label={`أنقص ${topic.shortName}`} aria-disabled={points === 0}
            onClick={() => points > 0 && onChange((current) => stepped(current, topic.id, -1))}>
            <Minus aria-hidden="true" />
          </Button>
          <input type="range" min={0} max={BUDGET_LIMIT} value={points}
            aria-label={`نقاط ${topic.shortName}`} aria-valuetext={countPoints(points)}
            onChange={(event) => onChange((current) => withPoints(current, topic.id, Number(event.target.value)))}
            className="sz-points-range w-0 flex-1" style={{ '--points': `${points}%` } as React.CSSProperties} />
          <Button type="button" variant="ghost" size="icon" className={STEP_BUTTON}
            aria-label={`زِد ${topic.shortName}`} aria-disabled={remaining(plan) === 0}
            onClick={() => remaining(plan) > 0 && onChange((current) => stepped(current, topic.id, 1))}>
            <Plus aria-hidden="true" />
          </Button>
          <span className="sz-display w-10 shrink-0 text-center text-2xl tabular-nums text-foreground" aria-hidden="true">{points}</span>
        </div>
      </div>

      <div id={detailsId} hidden={!open} className="pt-4">
        <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">{topic.desc}</p>
        <div role="group" aria-label={`الملفات الفرعية: ${topic.shortName}`} className="mt-3 grid gap-2 sm:grid-cols-2">
          {topic.subFiles.map((sub) => {
            const checked = plan.subFiles.includes(sub.id);
            return (
              <label key={sub.id}
                className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                  checked ? 'border-[hsl(var(--tile))] bg-[hsl(var(--tile)/0.08)]' : 'border-border hover:bg-muted/50')}>
                <input type="checkbox" checked={checked} onChange={() => onToggleSubFile(sub.id)} className="sr-only" />
                <span aria-hidden="true"
                  className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border',
                    checked ? 'border-transparent bg-[hsl(var(--tile))] text-card' : 'border-input bg-background')}>
                  {checked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-snug text-foreground">{sub.name}</span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{sub.desc}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </li>
  );
}
