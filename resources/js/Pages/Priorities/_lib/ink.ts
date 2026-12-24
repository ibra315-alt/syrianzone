import type { ShareBrandTokens } from '@/Lib/theme';
import type { SkyPhase } from './sky';
import { shareTile, tileToken } from './tiles';

/** The colours one picture is drawn with: the rosette, the street, and the sky behind them. */
export interface SceneInk {
  tile: (topicId: string) => string;
  /** A piece of the rosette nobody has bought yet, and a plot nothing stands on. */
  empty: string;
  /** What the rosette lies on: its joints, and the top of the sky. */
  ground: string;
  /** The line the street stands on, and its scaffolding. */
  line: string;
  shade: string;
  /** The windows with a light in them, how many in ten those are, and the others. */
  lamp: string;
  lampsInTen: number;
  window: string;
  /** The horizon, and what stands far off on it. */
  low: string;
  far: string;
  snow: string;
  sun: string;
  moon: string;
}

const token = (name: string, alpha?: number): string => `hsl(var(--${name})${alpha === undefined ? '' : ` / ${alpha}`})`;

/** The colours on the page, from the tokens of the reader's theme. */
export function pageInk(phase: SkyPhase = 'day'): SceneInk {
  return {
    tile: (topicId) => `hsl(${tileToken(topicId)})`,
    empty: token('muted'),
    ground: token(phase === 'day' ? 'card' : `sky-${phase}-top`),
    line: token('foreground'),
    shade: token('foreground', 0.13),
    lamp: token('sky-lamp'),
    lampsInTen: { day: 0, dusk: 4, night: 7 }[phase],
    window: token(phase === 'night' ? 'sky-night-top' : 'card', phase === 'night' ? 0.6 : 0.88),
    low: token(`sky-${phase}-low`),
    far: token(`sky-${phase}-far`),
    snow: phase === 'day' ? token('card') : token('sky-moon', 0.6),
    sun: token('sky-sun'),
    moon: token('sky-moon'),
  };
}

/** The `--sky-*` tokens as hex for the share image, kept equal to app.css by a test. Light is a day, dark a night. */
export const SHARE_SKY = {
  light: { low: '#d8e9f9', far: '#b3c7db' },
  dark: { low: '#1d254e', far: '#37406c' },
  sun: '#f6bb31',
  moon: '#f5eed6',
  lamp: '#fbca60',
} as const;

/** The same colours inline, for the share image: `tokens` are its frame's. */
export function shareInk(tokens: ShareBrandTokens): SceneInk {
  const { isDark } = tokens;
  return {
    tile: (topicId) => shareTile(topicId, isDark),
    empty: tokens.mutedSurface,
    ground: tokens.ground,
    line: tokens.ink,
    shade: isDark ? 'rgba(255,255,255,0.13)' : 'rgba(23,26,46,0.13)',
    lamp: SHARE_SKY.lamp,
    lampsInTen: isDark ? 7 : 0,
    window: tokens.ground,
    ...SHARE_SKY[isDark ? 'dark' : 'light'],
    snow: isDark ? SHARE_SKY.moon : tokens.ground,
    sun: SHARE_SKY.sun,
    moon: SHARE_SKY.moon,
  };
}
