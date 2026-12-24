import { describe, expect, it } from 'vitest';
import { skyAt } from './sky';

/** A moment by the clock in Damascus, three hours ahead of UTC. */
const damascus = (day: string, time: string) => skyAt(new Date(`${day}T${time}:00+03:00`));

describe('skyAt', () => {
  it('is day at noon, with the sun up', () => {
    const sky = damascus('2026-12-24', '12:00');
    expect(sky.phase).toBe('day');
    expect(sky.clock).toBe('12:00');
    expect(sky.sun?.height).toBeGreaterThan(0.4);
  });

  it('is night in the evening, with the sun down', () => {
    const sky = damascus('2026-12-24', '21:45');
    expect(sky.phase).toBe('night');
    expect(sky.sun).toBeNull();
    expect(sky.clock).toBe('21:45');
  });

  it('is dusk around sunset and around sunrise', () => {
    expect(damascus('2026-12-24', '17:35').phase).toBe('dusk');
    expect(damascus('2026-12-24', '07:35').phase).toBe('dusk');
  });

  it('puts the sun in the east before noon and in the west after it', () => {
    expect(damascus('2026-06-21', '08:00').sun?.side).toBe('east');
    expect(damascus('2026-06-21', '17:00').sun?.side).toBe('west');
  });

  it('shows the moon only when it is up: the full moon of 24 December 2026 rises at sunset', () => {
    expect(damascus('2026-12-24', '12:00').moon).toBeNull();
    expect(damascus('2026-12-24', '20:00').moon?.side).toBe('east');
    expect(damascus('2026-12-24', '20:00').moonAngle).toBeCloseTo(Math.PI, 0);
  });

  it('keeps to midnight as 00:00', () => {
    expect(damascus('2026-12-24', '00:00').clock).toBe('00:00');
  });
});
