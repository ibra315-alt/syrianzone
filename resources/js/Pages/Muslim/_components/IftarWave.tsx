import { memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronLeft, Pause, Play } from 'lucide-react';
import map from '../../../../data/atlas-map.json';
import { GOVERNORATES_BY_ID } from '@/Domain/geography/governorates';
import { useLocationPreference } from '@/Domain/location/preference';
import {
  CENTRES,
  clockAt,
  countdownTo,
  iftarOrder,
  isLit,
  minuteOf,
  sunsetLine,
  syriaClock,
  waveMoment,
  waveWindow,
  type IftarDay,
  type SunsetLine,
} from '@/Domain/prayer/iftarWave';
import { useNow } from '@/Domain/prayer/useNow';
import { formatGregorianSyrian } from '@/Lib/syrian-date';
import { cn } from '@/Lib/utils';

/** The country, with room beside the coast for its names. */
const VIEW = { x: 185, y: 130, w: 680, h: 590 };
/** Timetable minutes per second of replay: the wave crosses in about fifteen seconds. */
const REPLAY_SPEED = 2.4;
/** Longer than the drawing's diagonal, so the line and its light always cross all of it. */
const REACH = 1000;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nights-accent';

const ink = (token: string, alpha = 1) => `hsl(var(--nights-${token}) / ${alpha})`;
const nameOf = (id: string) => GOVERNORATES_BY_ID[id].nameAr;

/** Lamp light for a governorate: brightest at its centre, reaching its furthest corner. */
const LAMPS = map.governorates.map(({ id, d, focus }) => {
  const { x, y } = CENTRES[id];
  const reach = Math.hypot(Math.max(x - focus.x, focus.x + focus.w - x), Math.max(y - focus.y, focus.y + focus.h - y));
  return { id, d, x, y, reach };
});

/** Moves a drawing whose origin is on the line, and whose x axis points where the line is heading. */
function lineTransform({ at, perX, perY }: SunsetLine, minute: number): string {
  const cx = VIEW.x + VIEW.w / 2;
  const cy = VIEW.y + VIEW.h / 2;
  const slope = perX ** 2 + perY ** 2;
  const ahead = (minute - (at + cx * perX + cy * perY)) / slope;
  const angle = (Math.atan2(perY, perX) * 180) / Math.PI;
  return `translate(${(cx + ahead * perX).toFixed(2)} ${(cy + ahead * perY).toFixed(2)}) rotate(${angle.toFixed(3)})`;
}

/** The governorates' light. It redraws only when one of them lights, not on every frame of the line. */
const Lamps = memo(function Lamps({ prefix, lit }: { prefix: string; lit: string }) {
  const on = new Set(lit.split(' '));
  return LAMPS.map(({ id, d }) => (
    <path
      key={id}
      d={d}
      fill={`url(#${prefix}-${id})`}
      className={cn('transition-opacity duration-1000 ease-out', on.has(id) ? 'opacity-100' : 'opacity-0')}
    />
  ));
});

const Cities = memo(function Cities({ lit, selected }: { lit: string; selected: string }) {
  const on = new Set(lit.split(' '));
  // Damascus and its countryside share one centre, so one lamp and one name mark it.
  return LAMPS.filter(({ id }) => id !== 'rural-damascus').map(({ id, x, y }) => {
    const chosen = id === selected || (id === 'damascus' && selected === 'rural-damascus');
    return (
      <g key={id} className={cn(!chosen && 'max-sm:[&>text]:hidden')}>
        <circle
          cx={x}
          cy={y}
          r={chosen ? 6 : 4}
          strokeWidth={2}
          style={{ fill: on.has(id) ? ink('ramp-6') : ink('land'), stroke: on.has(id) ? ink('bg') : ink('muted') }}
          className="transition-[fill,stroke] duration-1000"
        />
        <text
          x={x}
          y={id === 'daraa' ? y + 10 : y - 10}
          dominantBaseline={id === 'daraa' ? 'hanging' : undefined}
          textAnchor="middle"
          paintOrder="stroke"
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ stroke: ink('bg', 0.75) }}
          className={cn('fill-nights-ink text-[32px] sm:text-[17px] xl:text-[14px]', chosen ? 'font-bold' : 'font-medium')}
        >
          {nameOf(chosen ? selected : id)}
        </text>
      </g>
    );
  });
});

function WaveMap({ line, minute, lit, selected, onSelect }: {
  line: SunsetLine;
  minute: number;
  lit: string;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const prefix = useId();
  const moved = lineTransform(line, minute);
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      aria-hidden="true"
      className="block max-h-[85svh] w-full rounded-xl bg-nights-surface"
    >
      <defs>
        {/* Evening light: warm ahead of the line, and dying down behind it. */}
        <linearGradient id={`${prefix}-dusk`}>
          <stop offset="0" style={{ stopColor: ink('ramp-2', 0) }} />
          <stop offset="0.34" style={{ stopColor: ink('ramp-2', 0.22) }} />
          <stop offset="0.47" style={{ stopColor: ink('ramp-3', 0.5) }} />
          <stop offset="0.5" style={{ stopColor: ink('ramp-5', 0.85) }} />
          <stop offset="0.53" style={{ stopColor: ink('ramp-4', 0.5) }} />
          <stop offset="0.68" style={{ stopColor: ink('ramp-3', 0.22) }} />
          <stop offset="1" style={{ stopColor: ink('ramp-3', 0) }} />
        </linearGradient>
        {LAMPS.map(({ id, x, y, reach }) => (
          <radialGradient key={id} id={`${prefix}-${id}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach}>
            <stop offset="0" style={{ stopColor: ink('ramp-6') }} />
            <stop offset="0.1" style={{ stopColor: ink('ramp-5') }} />
            <stop offset="0.35" style={{ stopColor: ink('accent', 0.85) }} />
            <stop offset="1" style={{ stopColor: ink('ramp-4', 0.6) }} />
          </radialGradient>
        ))}
        <rect
          id={`${prefix}-light`}
          x={-260}
          y={-REACH}
          width={520}
          height={2 * REACH}
          fill={`url(#${prefix}-dusk)`}
          transform={moved}
        />
        <clipPath id={`${prefix}-land`}><path d={map.outline} /></clipPath>
        <clipPath id={`${prefix}-passed`}>
          <rect x={-REACH} y={-REACH} width={REACH} height={2 * REACH} transform={moved} />
        </clipPath>
      </defs>
      <path d={map.sea} className="sz-nights-sea" />
      <use href={`#${prefix}-light`} opacity={0.25} />
      <path d={map.outline} className="sz-nights-land" />
      {/* No ground west of the line is ever lit, even in a governorate whose minute has come. */}
      <g clipPath={`url(#${prefix}-passed)`}><Lamps prefix={prefix} lit={lit} /></g>
      <g clipPath={`url(#${prefix}-land)`}>
        <use href={`#${prefix}-light`} />
        <path d={`M0 ${-REACH}V${REACH}`} strokeWidth={2} style={{ stroke: ink('ramp-6') }} transform={moved} />
      </g>
      <path d={map.governorateLines} fill="none" strokeWidth={1.25} style={{ stroke: ink('bg', 0.7) }} />
      <path d={map.outline} fill="none" strokeWidth={1.5} className="sz-nights-outline" />
      {/* Damascus is smaller than the dot that already marks it. */}
      {selected !== 'damascus' && (
        <path
          d={LAMPS.find(({ id }) => id === selected)?.d}
          fill="none"
          strokeWidth={2.5}
          strokeLinejoin="round"
          className="stroke-nights-ink"
        />
      )}
      <Cities lit={lit} selected={selected} />
      {map.governorates.map(({ id, d }) => (
        <path key={id} d={d} fill="transparent" className="cursor-pointer" onClick={() => onSelect(id)} />
      ))}
    </svg>
  );
}

/** The replay's clock: it runs once by itself when first seen, unless the visitor prefers stillness. */
function useReplay(line: SunsetLine, day: IftarDay, enabled: boolean, finished: boolean) {
  const { start, end } = useMemo(() => waveWindow(line), [line]);
  const [minute, setMinute] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const shown = minute ?? (finished ? end : start);

  useEffect(() => {
    setMinute(null);
    setPlaying(false);
    const element = stage.current;
    if (!enabled || finished || !element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMinute(minuteOf(day.maghrib[iftarOrder(day)[7]]));
      return;
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      setPlaying(true);
    }, { threshold: 0.4 });
    seen.observe(element);
    return () => seen.disconnect();
  }, [day, enabled, finished]);

  useEffect(() => {
    if (!playing) return;
    let last: number | null = null;
    let frame = requestAnimationFrame(function step(time) {
      const elapsed = last === null ? 0 : Math.min(time - last, 100);
      last = time;
      setMinute((current) => Math.min(end, (current ?? start) + (elapsed / 1000) * REPLAY_SPEED));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, start, end]);

  useEffect(() => {
    if (shown >= end) setPlaying(false);
  }, [shown, end]);

  return {
    stage,
    start,
    end,
    minute: shown,
    playing,
    toggle: () => {
      if (!playing && shown >= end) setMinute(start);
      setPlaying(!playing);
    },
    scrub: (next: number) => {
      setPlaying(false);
      setMinute(next);
    },
  };
}

/**
 * Maghrib crossing Syria. Until the evening's wave is over it follows the clock
 * in Syria and nothing else; on any other day it is a replay of the day it names.
 */
export default function IftarWave({ days, today }: { days: IftarDay[]; today: string }) {
  const now = useNow();
  const preferred = useLocationPreference().city;
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = chosen ?? preferred;

  const clock = now ? syriaClock(now) : null;
  const { day, live, isToday } = waveMoment(days, clock?.date ?? today, clock?.minute ?? 0);
  const line = useMemo(() => sunsetLine(day), [day]);
  const order = useMemo(() => iftarOrder(day), [day]);
  const replaying = clock !== null && !live;
  const replay = useReplay(line, day, replaying, isToday);
  // The server cannot know the visitor's moment, so before the clock is read nothing is lit.
  const minute = clock === null ? 0 : live ? clock.minute : replay.minute;
  const lit = order.filter((id) => isLit(day, id, minute)).join(' ');

  const time = day.maghrib[selected];
  const arrived = isLit(day, selected, minute);
  const waiting = live && clock !== null && !arrived;
  const progress = ((replay.minute - replay.start) / (replay.end - replay.start)) * 100;

  return (
    <div dir="rtl" className="sz-nights-stage grid gap-4 rounded-2xl bg-nights-bg p-3 text-nights-ink sm:p-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
      <div className="flex flex-wrap items-end justify-between gap-x-4 px-1 lg:block">
        <div>
          <p className="text-sm text-nights-muted">
            {live && clock && 'اليوم، '}{formatGregorianSyrian(new Date(`${day.date}T12:00:00`))}
          </p>
          <p
            dir="ltr"
            className={cn('sz-nights-date mt-1 text-end text-5xl font-bold leading-none', arrived && 'text-nights-accent')}
          >
            {waiting ? countdownTo(minuteOf(time), clock.minute) : time}
          </p>
          <p className="mt-2 text-base font-semibold" role={live ? 'status' : undefined}>
            {waiting ? 'حتى المغرب في' : live && clock ? 'حان المغرب في' : 'المغرب في'} {nameOf(selected)}
          </p>
        </div>
        <Link
          href={`/muslim/ramadan/${selected}`}
          className={cn('inline-flex min-h-9 items-center gap-1 rounded text-sm font-semibold text-nights-accent hover:underline lg:mt-1', FOCUS)}
        >
          إمساكية {nameOf(selected)}
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div ref={replay.stage} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <WaveMap line={line} minute={minute} lit={lit} selected={selected} onSelect={setChosen} />
        {!live && (
          <div className={cn('mt-3 flex items-center gap-3 px-1', !replaying && 'invisible')}>
            <button
              type="button"
              onClick={replay.toggle}
              aria-label={replay.playing ? 'إيقاف' : 'تشغيل'}
              className={cn('grid size-11 shrink-0 place-items-center rounded-full bg-nights-accent text-nights-accent-ink', FOCUS)}
            >
              {replay.playing
                ? <Pause className="size-5 fill-current" aria-hidden="true" />
                : <Play className="size-5 fill-current" aria-hidden="true" />}
            </button>
            <input
              type="range"
              dir="rtl"
              aria-label="الوقت"
              aria-valuetext={clockAt(replay.minute)}
              min={replay.start}
              max={replay.end}
              step={0.25}
              value={replay.minute}
              onChange={(event) => replay.scrub(Number(event.target.value))}
              className="sz-nights-range min-w-0 flex-1"
              style={{ '--sz-range-progress': `${progress}%` } as CSSProperties}
            />
            <span dir="ltr" className="sz-nights-date w-14 shrink-0 text-center text-2xl font-bold">{clockAt(replay.minute)}</span>
          </div>
        )}
      </div>

      <ol className="grid grid-flow-col grid-cols-2 grid-rows-7 gap-x-1 sm:gap-x-2 lg:grid-flow-row lg:grid-cols-1 lg:grid-rows-none">
        {order.map((id) => {
          const on = isLit(day, id, minute);
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === selected}
                onClick={() => setChosen(id)}
                className={cn(
                  'flex min-h-10 w-full items-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-sm transition-colors hover:bg-nights-raised sm:gap-2 sm:px-2 lg:min-h-9',
                  id === selected && 'bg-nights-raised font-bold',
                  FOCUS,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('size-2.5 shrink-0 rounded-full border-2 transition-colors duration-700', on ? 'border-nights-accent bg-nights-accent' : 'border-nights-muted')}
                />
                <span className="flex-1 text-start">{nameOf(id)}</span>
                <bdi dir="ltr" className={cn('tabular-nums transition-colors duration-700', on ? 'text-nights-accent' : 'text-nights-muted')}>
                  {day.maghrib[id]}
                </bdi>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
