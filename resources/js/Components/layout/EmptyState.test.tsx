import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './Parts';

const box = (props: Partial<React.ComponentProps<typeof EmptyState>> = {}) =>
    renderToStaticMarkup(
        <EmptyState
            title="لا توجد مواقع مطابقة للبحث"
            description="جرّب تغيير التصنيف أو مسح نص البحث."
            action={<button type="button">مسح</button>}
            {...props}
        />,
    );

const patternIds = (html: string) => [...html.matchAll(/id="(sz-pat-orbit-[^"]+)"/g)].map((m) => m[1]);

describe('EmptyState', () => {
    it('renders one aria-hidden orbit pattern before the content', () => {
        const html = box();

        expect(html.match(/<svg aria-hidden="true"/g)).toHaveLength(1);
        expect(patternIds(html)).toHaveLength(1);
        expect(html).toContain('opacity:0.06');
        expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('لا توجد مواقع مطابقة للبحث'));
    });

    it('keeps the title, description and action', () => {
        const html = box();

        expect(html).toContain('لا توجد مواقع مطابقة للبحث');
        expect(html).toContain('جرّب تغيير التصنيف أو مسح نص البحث.');
        expect(html).toContain('<button type="button">مسح</button>');
    });

    it('clips the texture to the box and keeps the caller classes', () => {
        const outer = box({ className: 'mt-6' }).match(/^<div class="([^"]+)"/)?.[1] ?? '';

        for (const cls of ['relative', 'isolate', 'overflow-hidden', 'border-dashed', 'mt-6']) {
            expect(outer.split(' ')).toContain(cls);
        }
    });

    it('gives two boxes on one page different pattern ids', () => {
        const html = renderToStaticMarkup(
            <>
                <EmptyState title="أ" />
                <EmptyState title="ب" />
            </>,
        );

        const ids = patternIds(html);
        expect(ids).toHaveLength(2);
        expect(new Set(ids).size).toBe(2);
    });
});
