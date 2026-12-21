/**
 * Keyboard users get the same feedback as mouse users on the launcher tiles.
 *
 * Launcher tiles and link cards (home grid, navbar app panel, section cards,
 * 404 and search tiles) light up on hover: tint, border, icon lift, primary
 * title. Every such hover effect needs its `focus-visible` twin in the same
 * class string, or a Tab press shows only the focus ring while the pointer
 * shows the full state.
 *
 * Which twin depends on what carries `group`. When the root is the link or
 * button itself (FILES), `group-focus-visible` reaches it. When the root is a
 * card or list item wrapping the link (WRAPPER_FILES), the repo's own pattern
 * is `has-[:focus-visible]`, so parts use `group-has-[:focus-visible]`.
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
    'Pages/Aman/_components/reels/ReelCard.tsx',
    'Pages/Aman/_components/simulator/SmartphoneOS.tsx',
    'Pages/Justice/PlayingCard.tsx',
    'Pages/Muslim/Adhkar/_components/DhikrFocusView.tsx',
    'Pages/Phonebook/Index.tsx',
    'Pages/Transit/_components/SidebarRoutes.tsx',
];

const WRAPPER_FILES = [
    'Domain/govtcvs/OfficialCard.tsx',
    'Pages/Promises/_components/PromiseCard.tsx',
    'Pages/Recipes/_components/RecipeCard.tsx',
    'Pages/Ghars/_components/PlantCard.tsx',
    'Pages/Ghars/Index.tsx',
    'Pages/Wild/_components/SpeciesCard.tsx',
    'Pages/GovApps/GovAppsClient.tsx',
    'Pages/Sites/SitesClient.tsx',
    'Pages/SyOfficial/Index.tsx',
    'Pages/Priorities/PrioritiesApp.tsx',
];

type RootKind = 'focusable' | 'wrapper';

const TWINS: Record<RootKind, { part: string[]; root: string[] }> = {
    focusable: { part: ['group-focus-visible', 'group-focus'], root: ['focus-visible', 'focus'] },
    wrapper: { part: ['group-has-[:focus-visible]', 'group-focus-within'], root: ['has-[:focus-visible]', 'focus-within'] },
};

/**
 * `group-hover:X` (any variant prefix kept, e.g. `motion-reduce:`) needs a part
 * twin; on a tile root (`group …`) `hover:X` needs a root twin.
 */
function missingTwins(classes: string, kind: RootKind = 'focusable'): string[] {
    const tokens = classes.split(/\s+/);
    const isRoot = tokens.includes('group');
    const { part, root } = TWINS[kind];
    return tokens.flatMap((token) => {
        const group = token.match(/^((?:[\w-]+:)*)group-hover:(.+)$/);
        if (group) return part.some((v) => tokens.includes(`${group[1]}${v}:${group[2]}`)) ? [] : [token];
        const own = token.match(/^hover:(.+)$/);
        if (own && isRoot) return root.some((v) => tokens.includes(`${v}:${own[1]}`)) ? [] : [token];
        return [];
    });
}

/** A tile root (`group …`) or a part that reacts to it (`…group-hover:…`); plain buttons are out of scope. */
function isTileClass(classes: string): boolean {
    return classes.split(/\s+/).some((token) => token === 'group' || /(^|:)group-hover:/.test(token));
}

function offenders(relative: string, kind: RootKind): string[] {
    const source = readFileSync(path.join(JS_DIR, relative), 'utf8');
    // One quote kind per string, so `after:content-['']` inside "…" still counts;
    // template literals with `${…}` are skipped and their inner strings scanned.
    return [...source.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`$\n]*)`/g)]
        .map((m) => ({ classes: m[1] ?? m[2] ?? m[3] ?? '', index: m.index }))
        .filter(({ classes }) => classes.includes('hover:') && isTileClass(classes))
        .flatMap(({ classes, index }) =>
            missingTwins(classes, kind).map((token) => `${relative}:${source.slice(0, index).split('\n').length} ${token}`),
        );
}

describe('launcher tiles: keyboard focus matches hover', () => {
    it.each(FILES)('%s gives every hover effect a focus-visible twin', (relative) => {
        expect(offenders(relative, 'focusable')).toEqual([]);
    });

    it.each(WRAPPER_FILES)('%s gives every hover effect a has-focus-visible twin', (relative) => {
        expect(offenders(relative, 'wrapper')).toEqual([]);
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

    it('asks wrapper cards for the has-focus-visible twin', () => {
        expect(missingTwins('group-hover:scale-105 group-focus-visible:scale-105', 'wrapper')).toEqual(['group-hover:scale-105']);
        expect(missingTwins('group-hover:scale-105 group-has-[:focus-visible]:scale-105', 'wrapper')).toEqual([]);
        expect(missingTwins('group hover:border-primary/50 has-[:focus-visible]:border-primary/50', 'wrapper')).toEqual([]);
        expect(missingTwins('motion-reduce:group-hover:scale-100', 'wrapper')).toEqual(['motion-reduce:group-hover:scale-100']);
        expect(
            missingTwins('motion-reduce:group-hover:scale-100 motion-reduce:group-has-[:focus-visible]:scale-100', 'wrapper'),
        ).toEqual([]);
    });
});
