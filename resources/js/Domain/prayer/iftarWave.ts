import map from '../../../data/atlas-map.json';
import { GOVERNORATES } from '@/Domain/geography/governorates';

/**
 * The iftar wave: Maghrib crossing Syria from east to west on one day of the
 * Ramadan timetable.
 *
 * The timetable is the only source of the minutes. The moving sunset line is a
 * drawing fitted to them, and it is always late rather than early: someone could
 * break the fast by it. Minutes count from midnight in Syria.
 */
export interface IftarDay {
  /** `YYYY-MM-DD` */
  date: string;
  /** Governorate id to `HH:MM`. */
  maghrib: Record<string, string>;
}

/** Syria is UTC+3 all year, and the timetable is written in it. Phones with old zone tables still move it to UTC+2 in winter. */
const SYRIA_OFFSET_MS = 3 * 3_600_000;

export function minuteOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** The clock at a (fractional) minute, never rounded up to a minute that has not come. */
export function clockAt(minute: number): string {
  const whole = Math.floor(minute);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

/** The date and the minute it is in Syria. */
export function syriaClock(now: Date): { date: string; minute: number } {
  const syria = now.getTime() + SYRIA_OFFSET_MS;
  return { date: new Date(syria).toISOString().slice(0, 10), minute: (syria % 86_400_000) / 60_000 };
}

export function isLit(day: IftarDay, governorate: string, minute: number): boolean {
  return minute >= minuteOf(day.maghrib[governorate]);
}

/** Governorates in the order Maghrib reaches them. */
export function iftarOrder(day: IftarDay): string[] {
  return GOVERNORATES
    .toSorted((a, b) => minuteOf(day.maghrib[a.id]) - minuteOf(day.maghrib[b.id]) || a.pickerOrder - b.pickerOrder)
    .map(({ id }) => id);
}

/** Each governorate's centre, the point its times are calculated for, in the atlas drawing's units. */
export const CENTRES: Record<string, { x: number; y: number }> = Object.fromEntries(
  GOVERNORATES.map(({ id, lat, lng }) => {
    const { minLon, maxLat, kx, scale } = map.projection;
    return [id, { x: (lng - minLon) * kx * scale, y: (maxLat - lat) * scale }];
  }),
);

/** The minute the drawn line reaches a point: `at + x * perX + y * perY`. */
export interface SunsetLine {
  at: number;
  perX: number;
  perY: number;
}

export function lineMinute(line: SunsetLine, point: { x: number; y: number }): number {
  return line.at + point.x * line.perX + point.y * line.perY;
}

/**
 * The straight line that best fits the day's fourteen minutes, then held back
 * until it reaches no centre before that centre's own minute.
 */
export function sunsetLine(day: IftarDay): SunsetLine {
  const points = GOVERNORATES.map(({ id }) => ({ ...CENTRES[id], minute: minuteOf(day.maghrib[id]) }));
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const mx = mean(points.map(({ x }) => x));
  const my = mean(points.map(({ y }) => y));
  const mt = mean(points.map(({ minute }) => minute));
  const xx = mean(points.map(({ x }) => (x - mx) ** 2));
  const yy = mean(points.map(({ y }) => (y - my) ** 2));
  const xy = mean(points.map(({ x, y }) => (x - mx) * (y - my)));
  const xt = mean(points.map(({ x, minute }) => (x - mx) * (minute - mt)));
  const yt = mean(points.map(({ y, minute }) => (y - my) * (minute - mt)));
  const determinant = xx * yy - xy * xy;
  const perX = (xt * yy - yt * xy) / determinant;
  const perY = (yt * xx - xt * xy) / determinant;
  const at = Math.max(...points.map(({ x, y, minute }) => minute - x * perX - y * perY));
  return { at, perX, perY };
}

/** From the line touching Syria's eastern edge until it has left the western one. */
export function waveWindow(line: SunsetLine): { start: number; end: number } {
  const { left, right, top, bottom } = map.outlineBounds;
  const corners = [left, right].flatMap((x) => [top, bottom].map((y) => lineMinute(line, { x, y })));
  return { start: Math.floor(Math.min(...corners)), end: Math.ceil(Math.max(...corners)) };
}

export interface WaveMoment {
  day: IftarDay;
  /** The day's wave has yet to finish, by the clock in Syria: show the real minute only. */
  live: boolean;
  isToday: boolean;
}

/** Today when the timetable has it, otherwise its nearest day: the first before Ramadan, the last after it. */
export function waveMoment(days: readonly IftarDay[], today: string, minute: number): WaveMoment {
  const day = days.find(({ date }) => date >= today) ?? days[days.length - 1];
  const isToday = day.date === today;
  return { day, isToday, live: isToday && minute < waveWindow(sunsetLine(day)).end };
}

/** `HH:MM:SS` until a minute of the same day, rounded up so it never reads zero early. */
export function countdownTo(target: number, minute: number): string {
  const seconds = Math.max(0, Math.ceil((target - minute) * 60 - 1e-6));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
