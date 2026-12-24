import { useState } from 'react';
import { Copy, ImageDown, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { copyText } from '@/Lib/copy';
import type { Topic } from '../data';
import { headline, isComplete, planText, type Plan } from '../_lib/plan';
import City from './City';
import Rosette from './Rosette';
import RosetteHeart from './RosetteHeart';
import { cn } from '@/Lib/utils';

interface Props {
  plan: Plan;
  /** The address that opens this plan. */
  linkTo: () => string;
  onSave: () => void;
  className?: string;
}

/** The rosette as it is laid, then what the finished plan is called and the ways to keep it. */
export default function PlanResult({ plan, linkTo, onSave, className }: Props) {
  const [pointed, setPointed] = useState<Topic | null>(null);
  const result = headline(plan);

  return (
    <Card role="region" aria-label="النتيجة" className={cn('p-5 text-center sm:p-6', className)}>
      <Rosette plan={plan} pointed={pointed} onPoint={setPointed}
        className={cn('sz-rosette mx-auto w-full max-w-[17rem]', isComplete(plan) && 'sz-rosette-complete')}>
        <RosetteHeart plan={plan} pointed={pointed} />
      </Rosette>
      <City plan={plan} className="mx-auto mt-2 w-full max-w-[24rem]" />

      <div aria-live="polite" className="mx-auto mt-5 max-w-[24rem]">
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
    </Card>
  );
}
