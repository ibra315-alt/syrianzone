import { useState } from 'react';
import { Copy, ImageDown, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { copyText } from '@/Lib/copy';
import { cn } from '@/Lib/utils';
import type { Topic } from '../data';
import { pageInk } from '../_lib/ink';
import { headline, isComplete, planText, type Plan } from '../_lib/plan';
import type { Sky } from '../_lib/sky';
import City from './City';
import GovernorateSelect from './GovernorateSelect';
import Rosette from './Rosette';
import RosetteHeart from './RosetteHeart';
import SkyPanel from './SkyPanel';
import StreetNames from './StreetNames';
import ThreeStars from './ThreeStars';

interface Props {
  plan: Plan;
  sky: Sky | null;
  onGovernorate: (governorate: string | undefined) => void;
  /** The address that opens this plan. */
  linkTo: () => string;
  onSave: () => void;
  className?: string;
}

/** The rosette over the street it builds, then what the finished plan is called and the ways to keep it. */
export default function PlanResult({ plan, sky, onGovernorate, linkTo, onSave, className }: Props) {
  const [pointed, setPointed] = useState<Topic | null>(null);
  const [risen, setRisen] = useState(false);
  const result = headline(plan);
  const complete = isComplete(plan);
  const ink = pageInk(sky?.phase);

  return (
    <Card role="region" aria-label="النتيجة" className={cn('overflow-hidden text-center', className)}>
      <SkyPanel sky={sky} ink={ink} className="sz-scene-live">
        <div className="flex h-16 items-center justify-between px-3">
          <GovernorateSelect value={plan.governorate} onChange={onGovernorate} />
          {sky && (
            <p className="px-1 text-[13px] font-semibold text-foreground">
              دمشق <span className="tabular-nums">{sky.clock}</span>
            </p>
          )}
        </div>
        <div className={cn('relative mx-auto mt-1 w-[58%] max-w-60 sm:-mt-7', complete && !risen && 'sz-star-rise')}
          onAnimationEnd={(event) => event.animationName === 'sz-star-rise' && setRisen(true)}>
          {complete && !risen && <span aria-hidden="true" className="sz-halo absolute -inset-[16%]" />}
          <Rosette plan={plan} ink={ink} marked pointed={pointed} onPoint={setPointed}
            className={cn('sz-rosette', complete && 'sz-rosette-complete')}>
            <RosetteHeart plan={plan} pointed={pointed} />
          </Rosette>
          {complete && <ThreeStars colour={ink.sun} />}
        </div>
        <City plan={plan} ink={ink} className="pointer-events-none relative -mt-3" />
      </SkyPanel>
      <div className="pt-2.5">
        <StreetNames plan={plan} size={12.5} ink="hsl(var(--foreground))" muted="hsl(var(--muted-foreground))" />
      </div>

      <div className="p-5 sm:p-6">
        <div aria-live="polite" className="mx-auto max-w-[24rem]">
          {result ? (
            <>
              <h2 className="sz-display text-balance text-2xl leading-tight text-foreground sm:text-[1.75rem]">{result.title}</h2>
              <p className="mt-2 text-pretty text-[15px] leading-7 text-muted-foreground">{result.desc}</p>
            </>
          ) : (
            <p className="text-[15px] leading-7 text-muted-foreground">وزّع النقاط الباقية لتظهر نتيجتك.</p>
          )}
        </div>

        {result && (
          <div className="mx-auto mt-5 grid max-w-[24rem] grid-cols-2 gap-2">
            <Button type="button" size="xl" className="col-span-2 font-bold" onClick={onSave}>
              <ImageDown aria-hidden="true" />
              احفظ الصورة
            </Button>
            <Button type="button" variant="outline" size="lg" className="px-3"
              onClick={() => void copyText(linkTo(), { successMessage: 'نُسخ رابط أولوياتك' })}>
              <LinkIcon aria-hidden="true" />
              انسخ الرابط
            </Button>
            <Button type="button" variant="outline" size="lg" className="px-3"
              onClick={() => void copyText(planText(plan, linkTo()), { successMessage: 'نُسخ نص أولوياتك' })}>
              <Copy aria-hidden="true" />
              انسخ النص
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
