import { useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import ShareImageDialog from '@/Components/share/ShareImageDialog';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { notify } from '@/Lib/notify';
import { MAX_SUBFILES_CHECKED, TOPICS } from './data';
import { encodePlan, headline, isEmpty, toggledSubFile } from './_lib/plan';
import { usePlan } from './_lib/usePlan';
import { shareStateUrl } from './shareState';
import BudgetBar from './_components/BudgetBar';
import PlanComparison from './_components/PlanComparison';
import PlanNeeds from './_components/PlanNeeds';
import PlanResult from './_components/PlanResult';
import PrioritiesShareCard from './_components/PrioritiesShareCard';
import SharedPlan from './_components/SharedPlan';
import TopicRow from './_components/TopicRow';
import './_components/priorities.css';

export default function PrioritiesApp() {
  const { plan, shared, viewingShared, canRestore, change, reset, restore, startOwn } = usePlan();
  const [saving, setSaving] = useState(false);

  if (shared && viewingShared) return <SharedPlan plan={shared} onStart={startOwn} />;

  const title = headline(plan)?.title;
  const linkTo = () => shareStateUrl(window.location, encodePlan(plan));

  const toggleSubFile = (id: string) => {
    if (toggledSubFile(plan, id) === plan) {
      notify.warning(`اخترت ${MAX_SUBFILES_CHECKED} ملفات فرعية، وهو الحد الأقصى. ألغِ أحدها أولاً.`);
      return;
    }
    change((current) => toggledSubFile(current, id));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-6">
      <div className="space-y-4 lg:col-span-7">
        <BudgetBar plan={plan} onSave={() => setSaving(true)} />
        <Card className="p-4 sm:p-6">
          <div className="mb-4 flex min-h-10 items-center justify-between gap-3">
            <h2 className="sz-display text-xl text-foreground">وزّع نقاطك</h2>
            {canRestore ? (
              <Button type="button" variant="ghost" className="-me-3 text-muted-foreground" onClick={restore}>
                <Undo2 aria-hidden="true" />
                تراجع
              </Button>
            ) : !isEmpty(plan) && (
              <Button type="button" variant="ghost" className="-me-3 text-muted-foreground" onClick={reset}>
                <RotateCcw aria-hidden="true" />
                ابدأ من جديد
              </Button>
            )}
          </div>
          <ul className="divide-y divide-border">
            {TOPICS.map((topic) => (
              <TopicRow key={topic.id} topic={topic} plan={plan} onChange={change} onToggleSubFile={toggleSubFile} />
            ))}
          </ul>
        </Card>
      </div>

      <PlanResult plan={plan} linkTo={linkTo} onSave={() => setSaving(true)}
        className="lg:sticky lg:top-[calc(var(--sz-navbar-h)+1rem)] lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1" />

      {plan.subFiles.length > 0 && <PlanNeeds plan={plan} onAdd={toggleSubFile} className="lg:col-span-7 lg:col-start-1" />}
      <PlanComparison plan={plan} shared={shared} className="lg:col-span-7 lg:col-start-1" />

      <ShareImageDialog
        open={saving}
        onOpenChange={setSaving}
        title="بطاقة أولوياتك"
        description="اختر الشكل، ثم احفظ الصورة أو شاركها."
        filename="syrian-priorities.png"
        shareTitle={title}
        shareText={saving ? `أولوياتي لسوريا: ${title}\nرتّب أولوياتك وقارنها بأولوياتي:\n${linkTo()}` : undefined}
        allowPostOnX
        allowFormatToggle
        defaultFormat="story"
        renderCard={({ themeId, format, cardRef }) => (
          <PrioritiesShareCard ref={cardRef} plan={plan} themeId={themeId} format={format} />
        )}
      />
    </div>
  );
}
