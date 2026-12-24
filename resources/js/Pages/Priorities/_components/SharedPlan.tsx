import { useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { getGovernorateNameAr } from '@/Domain/geography/governorates';
import type { Topic } from '../data';
import { pageInk } from '../_lib/ink';
import { INVITER, headline, isComplete, needs, pointsOf, ranked, type Plan } from '../_lib/plan';
import type { Sky } from '../_lib/sky';
import { tileToken } from '../_lib/tiles';
import City from './City';
import Rosette from './Rosette';
import RosetteHeart from './RosetteHeart';
import ScaffoldSign from './ScaffoldSign';
import SkyPanel from './SkyPanel';
import ThreeStars from './ThreeStars';
import { TOPIC_ICONS } from './topicIcons';

/** Someone else's plan, opened from their link, before the visitor makes their own. */
export default function SharedPlan({ plan, sky, onStart }: { plan: Plan; sky: Sky | null; onStart: () => void }) {
  const [pointed, setPointed] = useState<Topic | null>(null);
  const chosen = needs(plan);
  const ink = pageInk(sky?.phase);
  const home = plan.governorate && getGovernorateNameAr(plan.governorate);

  return (
    <Card className="mx-auto grid max-w-4xl overflow-hidden md:grid-cols-2">
      <SkyPanel sky={sky} ink={ink} className="sz-scene-live">
        <div className="relative mx-auto mt-14 w-[64%] max-w-80">
          <Rosette plan={plan} ink={ink} marked pointed={pointed} onPoint={setPointed} className="sz-rosette sz-rosette-sweep">
            <RosetteHeart plan={plan} pointed={pointed} />
          </Rosette>
          {isComplete(plan) && <ThreeStars colour={ink.sun} />}
        </div>
        <City plan={plan} ink={ink} className="pointer-events-none -mt-1" />
      </SkyPanel>
      <div className="p-5 sm:p-8">
        <h2 className="text-sm font-semibold text-muted-foreground">
          أولويات {INVITER}{home && ` من ${home}`}
        </h2>
        <p className="sz-display mt-1 text-balance text-2xl leading-tight text-foreground sm:text-3xl">{headline(plan)?.title}</p>
        <ol className="mt-4 divide-y divide-border border-y border-border text-[15px]">
          {ranked(plan).map((topic) => {
            const Icon = TOPIC_ICONS[topic.id];
            return (
              <li key={topic.id} className="flex items-center gap-2.5 py-2.5">
                <Icon className="size-5 shrink-0" style={{ color: `hsl(${tileToken(topic.id)})` }} aria-hidden="true" />
                <span className="min-w-0 flex-1 font-semibold text-foreground">{topic.name}</span>
                <span className="font-bold tabular-nums text-foreground">{pointsOf(plan, topic.id)}</span>
              </li>
            );
          })}
        </ol>
        {chosen.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-muted-foreground">الأكثر إلحاحاً</h3>
            <ul className="mt-2 space-y-1.5 text-[15px] leading-snug text-foreground">
              {chosen.map((need) => (
                <li key={need.sub.id} className="flex items-start gap-2.5">
                  <ScaffoldSign topicId={need.topic.id} waiting={need.missing.length > 0} />
                  <span>
                    {need.sub.name}
                    {need.missing.length > 0 && <span className="sr-only">، ينقصه ما يجب أن يسبقه</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button type="button" size="xl" className="mt-6 w-full font-bold" onClick={onStart}>رتّب أولوياتك وقارن</Button>
      </div>
    </Card>
  );
}
