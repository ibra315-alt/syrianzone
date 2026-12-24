import type { CSSProperties, ReactNode } from 'react';
import { moonLitPath } from '@/Lib/astronomy';
import type { SceneInk } from '../_lib/ink';
import type { Sky, SkyPlace } from '../_lib/sky';

/** Left, top and width of each star, in hundredths of the panel and in pixels. */
const STARS = [
  [6, 34, 2], [11, 19, 1.5], [17, 47, 1.5], [21, 27, 2], [25, 9, 1.5], [33, 5, 2], [41, 13, 1.5], [57, 6, 1.5],
  [66, 11, 2], [74, 5, 1.5], [79, 30, 2], [83, 18, 1.5], [88, 44, 1.5], [94, 25, 2], [96, 52, 1.5], [4, 56, 1.5],
] as const;

const MOON = 13;

interface Props {
  /** Null while the hour is not known: the panel then has no sky. */
  sky: Omit<Sky, 'clock'> | null;
  ink: SceneInk;
  /** Puts the sun or the moon between two rosettes instead of beside one. */
  between?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Looking south, as from the street: the east is on the left. The place goes on
 * a box around the drawing: html2canvas would apply it a second time inside it.
 */
const standing = ({ side, height }: SkyPlace, between: boolean): CSSProperties => ({
  position: 'absolute',
  left: between ? '50%' : side === 'east' ? '11%' : '89%',
  top: `${58 - height * 40}%`,
  width: 48,
  height: 48,
  marginLeft: -24,
  marginTop: -24,
});

/**
 * The sky behind a street, with what is really up there. Night brings its own
 * dark colours in every theme. It starts a pixel above the panel, which cuts it
 * off: html2canvas repeats a gradient, and leaves a row of its end at the top.
 */
export default function SkyPanel({ sky, ink, between = false, className, style, children }: Props) {
  const light = sky && (sky.sun ?? sky.moon);

  return (
    <div {...(sky?.phase === 'night' && { 'data-theme': 'nili-night', 'data-scheme': 'dark' })}
      className={className} style={{ position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', ...style }}>
      {sky && (
        <div dir="ltr" aria-hidden="true" className="sz-sky"
          style={{ position: 'absolute', inset: '-1px 0 0', background: `linear-gradient(${ink.ground}, ${ink.low})` }}>
          {sky.phase === 'night' && STARS.map(([left, top, size]) => (
            <span key={left} style={{ position: 'absolute', left: `${left}%`, top: `${top}%`, width: size, height: size, borderRadius: size, background: ink.moon, opacity: 0.75 }} />
          ))}
          {light && (
            <div style={standing(light, between)}>
              <svg viewBox="0 0 48 48" style={{ display: 'block', width: '100%' }} xmlns="http://www.w3.org/2000/svg">
                {sky.sun ? (
                  <>
                    <circle cx={24} cy={24} r={23} fill={ink.sun} opacity={0.18} />
                    <circle cx={24} cy={24} r={13} fill={ink.sun} />
                  </>
                ) : (
                  <>
                    <circle cx={24} cy={24} r={MOON} fill={ink.moon} opacity={0.14} />
                    <path d={moonLitPath(24, 24, MOON, sky.moonAngle) ?? undefined} fill={ink.moon} />
                  </>
                )}
              </svg>
            </div>
          )}
        </div>
      )}
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}
