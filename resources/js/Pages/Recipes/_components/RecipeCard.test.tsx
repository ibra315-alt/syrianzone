import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { RecipeSummary } from '@/Domain/recipes/types';
import RecipeCard from './RecipeCard';

vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
        <a href={href} {...rest}>{children}</a>
    ),
}));

const recipe: RecipeSummary = {
    id: 1,
    name: 'كبة لبنية',
    description: null,
    slug: 'kibbeh-labniyeh',
    url: '/recipes/kibbeh-labniyeh',
    image_url: '/storage/recipes/kibbeh.webp',
    image_thumb_url: null,
    time_needed: [],
    servings: null,
    difficulty: 'easy',
    status: 'approved',
    needs_reapproval: false,
    rejection_reason: null,
    is_anonymous: false,
    author_name: 'Test',
    author_id: null,
    author_avatar_url: null,
    city: null,
    tags: [],
    created_at: null,
    updated_at: null,
    approved_at: null,
};

/** Class list of the link that wraps the recipe photo. */
function imageLinkClasses(): string[] {
    const html = renderToStaticMarkup(<RecipeCard recipe={recipe} />);
    const match = html.match(/<a [^>]*class="([^"]*)"[^>]*><img /);
    return match?.[1].split(' ') ?? [];
}

describe('RecipeCard photo link focus', () => {
    // The photo fills the link and is scaled on hover/focus, so it paints over
    // anything the link draws on itself: an inset ring (box-shadow) or an
    // outline. The ring lives on the link's ::after layer, which paints after
    // the photo and so stays visible.
    it('draws its focus ring on a layer above the photo', () => {
        const classes = imageLinkClasses();

        expect(classes).toEqual(
            expect.arrayContaining([
                'relative',
                'after:pointer-events-none',
                'after:absolute',
                'after:inset-0',
                'focus-visible:after:ring-2',
                'focus-visible:after:ring-inset',
                'focus-visible:after:ring-ring',
            ]),
        );
        expect(classes).not.toContain('focus-visible:ring-inset');
        expect(classes).not.toContain('focus-visible:ring-2');
    });
});
