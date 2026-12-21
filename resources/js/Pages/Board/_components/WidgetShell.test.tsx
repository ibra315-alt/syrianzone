import { renderToStaticMarkup } from 'react-dom/server';
import { Timer } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { WidgetShell } from './WidgetShell';

function viewportClasses(html: string): string[] {
  const match = html.match(/data-radix-scroll-area-viewport=""[^>]*class="([^"]*)"|class="([^"]*)"[^>]*data-radix-scroll-area-viewport=""/);
  if (!match) throw new Error('The shell rendered no scroll area viewport.');
  // the markup escapes the & and > in arbitrary variants such as [&>div]:
  const decoded = (match[1] ?? match[2]).replaceAll('&amp;', '&').replaceAll('&gt;', '>');
  return decoded.split(/\s+/);
}

describe('WidgetShell', () => {
  it('lets the body fill the tile, so centred and bottom-pinned widgets line up', () => {
    const html = renderToStaticMarkup(
      <WidgetShell title="الساعة" icon={Timer}>
        <div className="flex h-full flex-col items-center justify-center">22:11</div>
      </WidgetShell>,
    );
    const classes = viewportClasses(html);

    // Radix wraps the children in a div of its own. As a block it is only as
    // tall as its content, so a child's h-full resolves to nothing; as a grid
    // at least the viewport's height, the child fills the tile and still grows.
    expect(classes).toContain('[&>div]:!grid');
    expect(classes).toContain('[&>div]:min-h-full');
    expect(classes).not.toContain('[&>div]:!block');
  });

  it('marks the header with a light accent in the theme colour, without making it taller', () => {
    const html = renderToStaticMarkup(<WidgetShell title="الساعة" icon={Timer} />);
    const header = html.match(/<div class="([^"]*)"><span class="([^"]*)"><svg[^>]*aria-hidden="true"/);
    if (!header) throw new Error('The header icon is not wrapped in its accent chip.');
    const [, headerClasses, chipClasses] = header;

    expect(headerClasses.split(' ')).toContain('bg-primary/5');
    expect(chipClasses.split(' ')).toEqual(expect.arrayContaining(['bg-primary/15', 'text-primary']));
    // the chip is taller than the title's line: the negative margin keeps the
    // header, and so every tile's body, the height it was
    expect(chipClasses.split(' ')).toContain('-my-1');
  });

  it('leaves the body unwrapped for a widget that owns its scroll region', () => {
    const html = renderToStaticMarkup(
      <WidgetShell title="ملاحظات" icon={Timer} scroll={false}>
        <textarea aria-label="ملاحظات" />
      </WidgetShell>,
    );

    expect(html).not.toContain('data-radix-scroll-area-viewport');
  });
});
