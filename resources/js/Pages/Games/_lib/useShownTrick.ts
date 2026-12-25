import { useEffect, useState } from 'react';
import type { CardPlay, CardTrick } from '@/Domain/cards/types';
import { useSweep } from './useSweep';

/** How long a finished trick stays before it goes to its winner (the server waits 1.6 s before the next card). */
const TRICK_SHOWN_MS = 1_300;

interface ShownTrick {
  plays: CardPlay[];
  winner: number | null;
  sweeping: boolean;
  /** No finished trick is left on the table. */
  clear: boolean;
}

/** The trick to draw on an online table: the running one, or the last one for a moment after it was taken. */
export function useShownTrick(current: CardPlay[], last: CardTrick | null): ShownTrick {
  const finished = current.length === 0 ? last : null;
  const key = finished?.plays.map((play) => play.card).join() ?? null;
  const [cleared, setCleared] = useState<string | null>(null);
  const { sweeping, sweep } = useSweep(() => setCleared(key));

  useEffect(() => {
    if (!key) return;
    const timer = window.setTimeout(sweep, TRICK_SHOWN_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one wait per finished trick
  }, [key]);

  if (!finished) return { plays: current, winner: null, sweeping: false, clear: true };
  if (cleared === key) return { plays: [], winner: null, sweeping: false, clear: true };
  return { plays: finished.plays, winner: finished.winner, sweeping, clear: false };
}
