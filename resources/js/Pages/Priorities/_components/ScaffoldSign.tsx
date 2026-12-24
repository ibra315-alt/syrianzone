import { tileToken } from '../_lib/tiles';

const OPENINGS = 'M8.5 6.5 h2.5 v3 h-2.5 Z M13 6.5 h2.5 v3 h-2.5 Z M8.5 12 h2.5 v3 h-2.5 Z M13 12 h2.5 v3 h-2.5 Z M10 22 v-4 h4 v4 Z';

/** A chosen sub-file as its file's building on the street, in scaffolding while something it needs is missing. */
export default function ScaffoldSign({ topicId, waiting }: { topicId: string; waiting: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect x={6} y={3.5} width={12} height={18.5} rx={1} fill={`hsl(${tileToken(topicId)})`} />
      <path d={OPENINGS} fill="hsl(var(--card))" />
      {waiting && (
        <path className="sz-scaffold" d="M3.5 1.5 V22 M20.5 1.5 V22 M1.5 10.8 H22.5 M1.5 16.4 H22.5 M3.5 16.4 L20.5 10.8" fill="none" stroke="hsl(var(--foreground))" strokeWidth={1.1} strokeLinecap="round" />
      )}
    </svg>
  );
}
