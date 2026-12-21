/**
 * Printing hides the site's own chrome (top bars, site footer), not every
 * <header> and <footer>: page titles, card headings and source notes are
 * content and must reach the paper.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
  Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

const { PageHeader } = await import('@/Components/layout/PageHeader');

const JS_DIR = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFileSync(path.join(JS_DIR, rel), 'utf8');

function printBlock(): string {
  const css = readFileSync(path.join(JS_DIR, '..', 'css', 'app.css'), 'utf8');
  return css.match(/@media print \{[\s\S]*?\n\}/)?.[0] ?? '';
}

describe('print chrome', () => {
  it('the print rule does not hide every header and footer element', () => {
    const selectors = printBlock().match(/\{\s*([^{]*?)\{\s*display: none/)?.[1] ?? '';
    const list = selectors.split(',').map((s) => s.trim());

    expect(list).not.toContain('header');
    expect(list).not.toContain('footer');
    expect(list).toContain('.print\\:hidden');
  });

  it.each([
    ['Components/Navbar.tsx', /<header className=\{`[^`]*\bprint:hidden\b/],
    ['Pages/Home.tsx', /<header className="[^"]*\bprint:hidden\b/],
    ['Components/admin/AdminLayout.tsx', /<header className="[^"]*\bprint:hidden\b/],
  ])('%s keeps its top bar off the paper', (file, pattern) => {
    expect(read(file)).toMatch(pattern);
  });

  it('both site footer variants stay off the paper', () => {
    const footers = read('Components/SiteFooter.tsx').match(/<footer\s+className="[^"]*"/g) ?? [];

    expect(footers).toHaveLength(2);
    for (const tag of footers) expect(tag).toMatch(/\bprint:hidden\b/);
  });

  it('a page header prints its title but not its breadcrumb or actions', () => {
    const html = renderToStaticMarkup(
      <PageHeader
        title="مقلوبة"
        breadcrumbs={[{ label: 'وصفاتنا', href: '/recipes' }, { label: 'مقلوبة' }]}
        actions={<button type="button">مشاركة</button>}
      />,
    );

    expect(html).toMatch(/<header class="(?![^"]*print:hidden)[^"]*">/);
    expect(html).toMatch(/<nav aria-label="مسار التنقل" class="[^"]*\bprint:hidden\b/);
    expect(html).toMatch(/<div class="[^"]*\bprint:hidden\b[^"]*"><button/);
    expect(html).toContain('<h1');
  });

  it('the Ramadan timetable keeps its own print title instead of a second one', () => {
    expect(read('Pages/Muslim/Ramadan/Show.tsx')).toMatch(/<MuslimShell[^>]*headerClassName="print:hidden"/);
    expect(read('Pages/Muslim/_components/MuslimShell.tsx')).toMatch(/<PageHeader[\s\S]*?className=\{headerClassName\}/);
  });
});
