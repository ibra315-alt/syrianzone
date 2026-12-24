import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import type { Topic } from '../data';
import { headline, needs, pointsOf, ranked, type Plan } from '../_lib/plan';
import { tileToken } from '../_lib/tiles';
import Rosette from './Rosette';
import RosetteHeart from './RosetteHeart';

/** Someone else's plan, opened from their link, before the visitor makes their own. */
export default function SharedPlan({ plan, onStart }: { plan: Plan; onStart: () => void }) {
  const [pointed, setPointed] = useState<Topic | null>(null);
  const chosen = needs(plan);

  return (
    <Card className="mx-auto grid max-w-4xl items-center gap-x-10 gap-y-6 p-5 sm:p-8 md:grid-cols-2">
      <Rosette plan={plan} pointed={pointed} onPoint={setPointed}
        className="sz-rosette sz-rosette-sweep mx-auto w-full max-w-[22rem]">
        <RosetteHeart plan={plan} pointed={pointed} />
      </Rosette>
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground">أولويات صاحب الرابط</h2>
        <p className="sz-display mt-1 text-balance text-2xl leading-tight text-foreground sm:text-3xl">{headline(plan)?.title}</p>
        <ol className="mt-4 divide-y divide-border border-y border-border text-[15px]">
          {ranked(plan).map((topic) => (
            <li key={topic.id} className="flex items-center gap-2.5 py-2.5">
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: `hsl(${tileToken(topic.id)})` }} aria-hidden="true" />
              <span className="min-w-0 flex-1 font-semibold text-foreground">{topic.name}</span>
              <span className="font-bold tabular-nums text-foreground">{pointsOf(plan, topic.id)}</span>
            </li>
          ))}
        </ol>
        {chosen.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-muted-foreground">الأكثر إلحاحاً</h3>
            <ul className="mt-1.5 list-disc space-y-1 ps-5 text-[15px] leading-relaxed text-foreground">
              {chosen.map((need) => <li key={need.sub.id}>{need.sub.name}</li>)}
            </ul>
          </div>
        )}
        <Button type="button" size="xl" className="mt-6 w-full font-bold" onClick={onStart}>رتّب أولوياتك وقارن</Button>
      </div>
    </Card>
  );
}
