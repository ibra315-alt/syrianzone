import { useEffect, useState } from 'react';
import { prefersStill } from './cardFlight';

/** How long a finished trick takes to slide to its winner. */
const SWEEP_MS = 320;

interface Sweep {
  /** The finished trick is on its way to the seat that took it. */
  sweeping: boolean;
  /** Send it; `onDone` runs when it has arrived. */
  sweep: () => void;
  /** Drop a sweep under way (a new game). */
  stop: () => void;
}

/** Clears a finished trick off the table: it slides to its winner, or goes at once without motion. */
export function useSweep(onDone: () => void): Sweep {
  const [sweeping, setSweeping] = useState(false);
  useEffect(() => {
    if (!sweeping) return;
    const timer = window.setTimeout(() => {
      setSweeping(false);
      onDone();
    }, SWEEP_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `onDone` only sets state
  }, [sweeping]);
  return {
    sweeping,
    sweep: () => (prefersStill() ? onDone() : setSweeping(true)),
    stop: () => setSweeping(false),
  };
}
