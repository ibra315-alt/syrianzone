import { useEffect, useState } from 'react';
import { GOVERNORATES_BY_ID } from '@/Domain/geography/governorates';
import { getMoonAltitudeDeg, getMoonState, getSunAltitudeDeg } from '@/Lib/astronomy';

const DAMASCUS = GOVERNORATES_BY_ID.damascus;
const MINUTE = 60_000;

export type SkyPhase = 'day' | 'dusk' | 'night';

/** Where the sun or the moon stands: on which side, and how far up from the horizon (0) towards the top (1). */
export interface SkyPlace {
  side: 'east' | 'west';
  height: number;
}

export interface Sky {
  phase: SkyPhase;
  sun: SkyPlace | null;
  moon: SkyPlace | null;
  /** The phase angle `moonLitPath` draws the moon from. */
  moonAngle: number;
  /** The hour there, as `21:45`. */
  clock: string;
}

/** The sky of the share image: noon in the light one, and in the dark one the moon of the night it is made. */
export const shareSky = (isDark: boolean, moonAngle: number): Omit<Sky, 'clock'> => ({
  phase: isDark ? 'night' : 'day',
  sun: isDark ? null : { side: 'east', height: 0.9 },
  moon: isDark ? { side: 'west', height: 0.9 } : null,
  moonAngle,
});

const CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function placeOf(altitudeAt: typeof getSunAltitudeDeg, now: Date): SkyPlace | null {
  const altitude = altitudeAt(now, DAMASCUS.lat, DAMASCUS.lng);
  if (altitude <= 0) return null;
  const later = altitudeAt(new Date(now.getTime() + 5 * MINUTE), DAMASCUS.lat, DAMASCUS.lng);
  return { side: later > altitude ? 'east' : 'west', height: Math.min(1, altitude / 70) };
}

/** The sky over Damascus at a moment: real sun, real moon. */
export function skyAt(now: Date): Sky {
  const altitude = getSunAltitudeDeg(now, DAMASCUS.lat, DAMASCUS.lng);
  return {
    phase: altitude > 6 ? 'day' : altitude > -6 ? 'dusk' : 'night',
    sun: placeOf(getSunAltitudeDeg, now),
    moon: placeOf(getMoonAltitudeDeg, now),
    moonAngle: getMoonState(now).phaseAngleRad,
    clock: CLOCK.format(now),
  };
}

/** The sky over Damascus now. Null until the page is in the browser: a saved copy of it holds someone else's hour. */
export function useSky(): Sky | null {
  const [sky, setSky] = useState<Sky | null>(null);

  useEffect(() => {
    const look = () => setSky(skyAt(new Date()));
    look();
    const timer = setInterval(look, MINUTE);
    return () => clearInterval(timer);
  }, []);

  return sky;
}
