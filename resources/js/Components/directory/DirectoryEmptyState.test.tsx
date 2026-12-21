import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SearchX } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import DirectoryEmptyState from './DirectoryEmptyState';

const box = (props: Partial<React.ComponentProps<typeof DirectoryEmptyState>> = {}) =>
    renderToStaticMarkup(
        <DirectoryEmptyState
            icon={SearchX}
            title="لا توجد نتائج مطابقة"
            description="جرّب كلمة بحث أخرى."
            directory={{ isFiltered: true, clear: () => {} }}
            {...props}
        />,
    );

const patternIds = (html: string) => [...html.matchAll(/id="(sz-pat-orbit-[^"]+)"/g)].map((m) => m[1]);

describe('DirectoryEmptyState', () => {
    it('renders one orbit pattern at 6% before the content', () => {
        const html = box();

        expect(patternIds(html)).toHaveLength(1);
        expect(html).toContain('opacity:0.06');
        expect(html.indexOf('sz-pat-orbit-')).toBeLessThan(html.indexOf('لا توجد نتائج مطابقة'));
    });

    it('keeps the heading, description and clear button above the texture', () => {
        const html = box();

        expect(html).toMatch(/<h2 class="relative [^"]*">لا توجد نتائج مطابقة<\/h2>/);
        expect(html).toMatch(/<p class="relative [^"]*">جرّب كلمة بحث أخرى.<\/p>/);
        expect(html).toMatch(/<button[^>]*class="[^"]*\brelative\b[^"]*"[^>]*>مسح التصفية<\/button>/);
    });

    it('clips the texture to the card and keeps the caller classes', () => {
        const outer = box({ className: 'mt-6' }).match(/^<div class="([^"]+)"/)?.[1] ?? '';

        for (const cls of ['relative', 'isolate', 'overflow-hidden', 'border-dashed', 'mt-6']) {
            expect(outer.split(' ')).toContain(cls);
        }
    });

    it('hides the clear button when nothing is filtered', () => {
        expect(box({ directory: { isFiltered: false, clear: () => {} } })).not.toContain('مسح التصفية');
    });
});
