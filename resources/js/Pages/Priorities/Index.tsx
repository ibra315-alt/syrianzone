import PrioritiesApp from './PrioritiesApp';
import MainLayout from '@/Layouts/MainLayout';
import { PageBody, PageHeader } from '@/Components/layout';

export default function PrioritiesPage() {
    return (
        <MainLayout>
            <div className="min-h-dvh flex flex-col bg-background text-foreground transition-colors">
                <PageHeader
                    title="أولويات سوريا المستقبل"
                    description="وزّع 100 نقطة على ستة ملفات لسوريا الحرة، واحفظ بطاقتك لتشاركها."
                    divider
                />

                <PageBody className="flex-1 pt-6">
                    <PrioritiesApp />
                </PageBody>
            </div>
        </MainLayout>
    );
}
