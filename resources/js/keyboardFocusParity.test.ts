/**
 * Keyboard users get the same feedback as mouse users on the launcher tiles.
 *
 * Launcher tiles and link cards (home grid, navbar app panel, section cards,
 * 404 and search tiles) light up on hover: tint, border, icon lift, primary
 * title. Every such hover effect needs its `focus-visible` twin in the same
 * class string, or a Tab press shows only the focus ring while the pointer
 * shows the full state. The files listed here are the ones whose `group` root
 * is the link or button itself, so `group-focus-visible` reaches it.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const JS_DIR = path.dirname(fileURLToPath(import.meta.url));
const FILES = [
    'Pages/Home.tsx',
    'Components/Navbar.tsx',
    'Components/GlobalSearch.tsx',
    'Domain/games/GameTile.tsx',
    'Pages/Errors/NotFound.tsx',
    'Pages/About.tsx',
    'Pages/Abroad/Index.tsx',
    'Pages/Aman/Index.tsx',
    'Pages/Dashboard/Index.tsx',
    'Pages/Governorates/Index.tsx',
    'Pages/Muslim/Index.tsx',
    'Pages/Muslim/Ramadan/Index.tsx',
    'Pages/Places/Hub.tsx',
    'Pages/Places/Show.tsx',
    'Pages/Polls/Index.tsx',
    'Pages/Recipes/Cities/Index.tsx',
    'Pages/Recipes/Lists/Index.tsx',
    'Pages/Recipes/MealPlans/Browse.tsx',
    'Pages/SyId/Flag.tsx',
    'Pages/SyId/Logo.tsx',
    'Pages/SyId/SyidClient.tsx',
    'Pages/Transit/_components/landing/CityGrid.tsx',
    'Pages/Transit/_components/landing/CityCard.tsx',
    'Pages/Shawarma/Index.tsx',
];

/** `group-hover:X` needs `group-focus-visible:X`; on a tile root (`group …`) `hover:X` needs `focus-visible:X` (a plain `focus:` twin also counts). */
function missingTwins(classes: string): string[] {
    const tokens = classes.split(/\s+/);
    const isRoot = tokens.includes('group');
    return tokens.flatMap((token) => {
        const group = token.match(/^group-hover:(.+)$/);
        if (group) return ['group-focus-visible', 'group-focus'].some((v) => tokens.includes(`${v}:${group[1]}`)) ? [] : [token];
        const own = token.match(/^hover:(.+)$/);
        if (own && isRoot) return ['focus-visible', 'focus'].some((v) => tokens.includes(`${v}:${own[1]}`)) ? [] : [token];
        return [];
    });
}

/** A tile root (`group …`) or a part that reacts to it (`group-hover:…`); plain buttons are out of scope. */
function isTileClass(classes: string): boolean {
    return classes.split(/\s+/).some((token) => token === 'group' || token.startsWith('group-hover:'));
}

describe('launcher tiles: keyboard focus matches hover', () => {
    it.each(FILES)('%s gives every hover effect a focus-visible twin', (relative) => {
        const source = readFileSync(path.join(JS_DIR, relative), 'utf8');
        const offenders = [...source.matchAll(/(['"`])([^'"`\n]*\bhover:[^'"`\n]*)\1/g)]
            .filter((m) => isTileClass(m[2]))
            .flatMap((m) =>
            missingTwins(m[2]).map((token) => `${relative}:${source.slice(0, m.index).split('\n').length} ${token}`),
        );

        expect(offenders).toEqual([]);
    });

    it('matches tokens exactly', () => {
        expect(missingTwins('group-hover:scale-105 group-focus-visible:scale-105')).toEqual([]);
        expect(missingTwins('group hover:bg-accent/60 focus-visible:bg-accent/60')).toEqual([]);
        expect(missingTwins('group hover:bg-accent/60 focus-visible:bg-accent/50')).toEqual(['hover:bg-accent/60']);
        expect(missingTwins('group-hover:text-primary')).toEqual(['group-hover:text-primary']);
        expect(missingTwins('group hover:bg-accent focus:bg-accent')).toEqual([]);
        expect(missingTwins('group hover:border-primary/50')).toEqual(['hover:border-primary/50']);
        expect(missingTwins('hover:border-primary/50')).toEqual([]);
    });
});
