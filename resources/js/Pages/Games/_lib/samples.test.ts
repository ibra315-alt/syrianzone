import { describe, expect, it } from 'vitest';
import { RATE, plucked, rushed, struck } from './samples';

const peakOf = (samples: Float32Array): number => samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0);

/** The pitch a recording repeats at, looked for around the one it should have. */
function pitchOf(samples: Float32Array, near: number): number {
  const from = Math.round(RATE * 0.12);
  const likeness = (lag: number): number => {
    let sum = 0;
    for (let i = from; i < from + 8_000; i++) sum += samples[i] * samples[i + lag];
    return sum;
  };
  const middle = Math.round(RATE / near);
  const lags = Array.from({ length: 21 }, (_, i) => middle - 10 + i);
  const best = lags.reduce((a, b) => (likeness(b) > likeness(a) ? b : a));
  // The top of the curve through the best lag and its neighbours.
  const [before, at, after] = [best - 1, best, best + 1].map(likeness);
  return RATE / (best + (before - after) / (2 * (before - 2 * at + after)));
}

describe('recordings', () => {
  const wood = struck({ hz: 600, modes: [[1, 1, 0.08], [2.57, 0.5, 0.04]], contact: { hz: 3_000, seconds: 0.006, level: 0.5 } });
  const paper = rushed({ from: 4_600, to: 1_900, q: 0.6, seconds: 0.055, rise: 0.14, grit: 0.5 });
  const string = plucked(196, 1.5);

  it('fill their range, end in silence and hold no broken number', () => {
    for (const samples of [wood, paper, string]) {
      expect(peakOf(samples)).toBeCloseTo(1);
      expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.001);
      expect(samples.every(Number.isFinite)).toBe(true);
    }
  });

  it('are the same on every visit', () => {
    expect(plucked(196, 1.5)).toEqual(string);
  });

  it('die away: a string is quieter after half a second, a knock is over', () => {
    expect(peakOf(string.slice(RATE / 2, RATE))).toBeLessThan(0.4);
    expect(wood.length).toBeLessThan(RATE / 10);
  });

  it('keep a string in tune, a few cents at most', () => {
    for (const hz of [147, 196, 311, 440]) {
      expect(Math.abs(1_200 * Math.log2(pitchOf(plucked(hz, 1.5), hz) / hz)), `${hz} Hz`).toBeLessThan(6);
    }
  });
});
