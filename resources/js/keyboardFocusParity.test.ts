/**
 * Keyboard users get the same feedback as mouse users on the launcher tiles.
 *
 * The home grid and the navbar's app panel light a tile up on hover (tint,
 * icon lift, primary label). Every such hover effect needs its
 * `focus-visible` twin in the same class string, or a Tab press shows only
 * the focus ring while the pointer shows the full state.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const JS_DIR = path.dirname(fileURLToPath(import.meta.url));
const FILES = ['Pages/Home.tsx', 'Components/Navbar.tsx'];

/** `group-hover:X` needs `group-focus-visible:X`; `hover:bg-…` needs `focus-visible:bg-…` (a plain `focus:` twin also counts). */
function missingTwins(classes: string): string[] {
    const tokens = classes.split(/\s+/);
    return tokens.flatMap((token) => {
        const group = token.match(/^group-hover:(.+)$/);
        if (group) return ['group-focus-visible', 'group-focus'].some((v) => tokens.includes(`${v}:${group[1]}`)) ? [] : [token];
        const own = token.match(/^hover:(bg-.+)$/);
        if (own) return ['focus-visible', 'focus'].some((v) => tokens.includes(`${v}:${own[1]}`)) ? [] : [token];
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
        expect(missingTwins('hover:bg-accent/60 focus-visible:bg-accent/60')).toEqual([]);
        expect(missingTwins('hover:bg-accent/60 focus-visible:bg-accent/50')).toEqual(['hover:bg-accent/60']);
        expect(missingTwins('group-hover:text-primary')).toEqual(['group-hover:text-primary']);
        expect(missingTwins('hover:bg-accent focus:bg-accent')).toEqual([]);
    });
});
