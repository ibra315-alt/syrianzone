import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../_lib/query', () => ({
  useWidgetQuery: () => ({
    data: {
      id: 1,
      name: 'مقلوبة',
      url: '/recipes/maqluba',
      image_url: 'https://media.syrian.zone/recipes/maqluba.webp',
      city: null,
      time_needed: [{ label: 'التحضير', value: 'من 30 ل 40 دقيقة' }],
      difficulty: 'متوسطة',
      tags: ['غداء', 'عشاء'],
    },
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: () => {},
  }),
}));

const { default: RecipeView } = await import('./View');

function render(rows: number): string {
  return renderToStaticMarkup(
    <RecipeView
      instanceId="w_recipe"
      config={{}}
      span={4}
      rows={rows}
      breakpoint="lg"
      editing={false}
      onConfigChange={() => {}}
    />,
  );
}

function linkClasses(html: string): string[] {
  const match = html.match(/<a [^>]*class="([^"]*)"/);
  if (!match) throw new Error('The recipe tile rendered no link.');
  return match[1].split(/\s+/);
}

describe('RecipeView', () => {
  it('puts the photo beside the text on a two-row tile, so the photo and the details both fit', () => {
    const html = render(2);

    expect(linkClasses(html)).toContain('flex-row');
    expect(html).toMatch(/<img [^>]*class="[^"]*\bh-full\b/);
  });

  it('keeps the photo above the text on a taller tile', () => {
    const html = render(3);

    expect(linkClasses(html)).toContain('flex-col');
    expect(html).toMatch(/<img [^>]*class="[^"]*\bh-24\b/);
  });
});
