import { describe, expect, it } from 'vitest';
import { GAME_SOUNDS, playSound, rast } from './gameSounds';

const cents = (from: number, to: number) => Math.round(1200 * Math.log2(to / from));

describe('game sounds', () => {
  it('climb the Rast scale: a third and a seventh a quarter tone flat, then the octave', () => {
    const degrees = [0, 1, 2, 3, 4, 5, 6, 7, 9].map((degree) => cents(rast(0), rast(degree)));
    expect(degrees).toEqual([0, 200, 350, 500, 700, 900, 1050, 1200, 1550]);
  });

  it('can be asked for before audio is available', () => {
    for (const sound of GAME_SOUNDS) expect(() => playSound(sound, 3)).not.toThrow();
  });
});
