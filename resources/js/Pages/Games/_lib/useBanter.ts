import { useCallback, useEffect, useRef, useState } from 'react';
import { pickLine, type Line, type Talk } from './banter';

/** How long a line stands by whoever said it. */
const LINE_MS = 2_600;
/** The table is quiet at least this long between two lines, unless something certain happened. */
const QUIET_MS = 7_000;

interface Banter {
  /** The line in the air, with a key that changes every time. */
  line: (Line & { key: number }) | null;
  /** Offer moments to talk about, the most telling first. */
  say: (talks: readonly Talk[]) => void;
}

/** Lets the computer players talk: one line at a time, never the same twice in a row, and not at every card. */
export function useBanter(): Banter {
  const [line, setLine] = useState<Banter['line']>(null);
  const last = useRef<{ text: string; at: number } | null>(null);

  const say = useCallback((talks: readonly Talk[]) => {
    const now = Date.now();
    const quiet = last.current !== null && now - last.current.at < QUIET_MS;
    const next = pickLine(quiet ? talks.filter((talk) => talk.chance === 1) : talks, last.current?.text ?? null);
    if (!next) return;
    last.current = { text: next.text, at: now };
    setLine({ ...next, key: now });
  }, []);

  useEffect(() => {
    if (!line) return;
    const timer = window.setTimeout(() => setLine(null), LINE_MS);
    return () => window.clearTimeout(timer);
  }, [line]);

  return { line, say };
}

/** How long the reader may think before somebody says something. */
const PATIENCE_MS = 16_000;

/** One of the two players beside the reader hurries them, once a turn. */
export function useImpatience(theirTurn: boolean, say: Banter['say']): void {
  useEffect(() => {
    if (!theirTurn) return;
    const timer = window.setTimeout(() => say([{ seat: Math.random() < 0.5 ? 1 : 3, moment: 'waiting', chance: 1 }]), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [theirTurn, say]);
}
