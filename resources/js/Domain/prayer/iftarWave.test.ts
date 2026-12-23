import { describe, expect, it } from 'vitest';
import timetable from '../../../data/imsakiya/1448.json';
import map from '../../../data/atlas-map.json';
import {
  CENTRES,
  clockAt,
  countdownTo,
  iftarOrder,
  isLit,
  lineMinute,
  minuteOf,
  sunsetLine,
  syriaClock,
  waveMoment,
  waveWindow,
  type IftarDay,
} from './iftarWave';

type Row = { date: string; maghrib: string };
const rows = timetable.governorates as Record<string, Row[]>;
const ids = Object.keys(rows);
const days: IftarDay[] = rows.damascus.map(({ date }, index) => ({
  date,
  maghrib: Object.fromEntries(ids.map((id) => [id, rows[id][index].maghrib])),
}));
/** The instant a clock in Syria shows `time`. */
const instant = (date: string, time: string) => new Date(`${date}T${time}+03:00`);

describe('the iftar wave against the timetable', () => {
  it('covers the fourteen governorates on every day of the timetable', () => {
    expect(ids).toHaveLength(14);
    expect(days).toHaveLength(timetable.meta.days_count);
    expect(map.governorates.map(({ id }) => id).toSorted()).toEqual(ids.toSorted());
    for (const id of ids) expect(rows[id].map(({ date }) => date)).toEqual(days.map(({ date }) => date));
  });

  it('lights no governorate one second early, and every one on its minute', () => {
    for (const [index, day] of days.entries()) {
      for (const id of ids) {
        const { maghrib } = rows[id][index];
        const at = instant(day.date, `${maghrib}:00`).getTime();
        const before = syriaClock(new Date(at - 1000));
        const on = syriaClock(new Date(at));
        expect([before.date, on.date]).toEqual([day.date, day.date]);
        expect(isLit(day, id, before.minute), `${id} ${day.date} before ${maghrib}`).toBe(false);
        expect(isLit(day, id, on.minute), `${id} ${day.date} at ${maghrib}`).toBe(true);
      }
    }
  });

  it('keeps the drawn line at or behind every governorate minute, by less than 90 seconds', () => {
    for (const day of days) {
      const line = sunsetLine(day);
      for (const id of ids) {
        const lag = lineMinute(line, CENTRES[id]) - minuteOf(day.maghrib[id]);
        expect(lag, `${id} ${day.date}`).toBeGreaterThanOrEqual(-1e-9);
        expect(lag, `${id} ${day.date}`).toBeLessThan(1.5);
      }
      expect(line.perX, 'the line moves from east to west').toBeLessThan(0);
    }
  });

  it('orders the governorates by the timetable', () => {
    expect(iftarOrder(days[0]).map((id) => `${id} ${days[0].maghrib[id]}`)).toEqual([
      'hasakah 17:50', 'deir-ez-zor 17:54', 'raqqa 17:58', 'aleppo 18:05', 'idlib 18:07', 'hama 18:08', 'homs 18:09',
      'latakia 18:11', 'tartus 18:12', 'damascus 18:13', 'rural-damascus 18:13', 'sweida 18:13', 'daraa 18:15', 'quneitra 18:15',
    ]);
    for (const day of days) {
      const minutes = iftarOrder(day).map((id) => minuteOf(day.maghrib[id]));
      expect(minutes).toEqual(minutes.toSorted((a, b) => a - b));
      expect(new Set(iftarOrder(day)).size).toBe(14);
    }
  });

  it('starts before the first minute and ends after the last', () => {
    for (const day of days) {
      const { start, end } = waveWindow(sunsetLine(day));
      const minutes = ids.map((id) => minuteOf(day.maghrib[id]));
      expect(start).toBeLessThan(Math.min(...minutes));
      expect(end).toBeGreaterThan(Math.max(...minutes));
    }
  });
});

describe('the clock in Syria', () => {
  it('agrees with the Asia/Damascus zone on every day of the timetable', () => {
    const zone = new Intl.DateTimeFormat('en-CA', {
      timeZone: timetable.meta.timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    });
    for (const { date } of days) {
      for (const utc of ['00:10', '15:13', '21:30']) {
        const now = new Date(`${date}T${utc}:00Z`);
        const clock = syriaClock(now);
        expect(`${clock.date}, ${clockAt(clock.minute)}`).toBe(zone.format(now));
      }
    }
  });

  it('counts down without reaching zero early', () => {
    const target = minuteOf('18:13');
    expect(countdownTo(target, syriaClock(instant('2027-02-08', '09:00:00')).minute)).toBe('09:13:00');
    expect(countdownTo(target, syriaClock(instant('2027-02-08', '18:12:59')).minute)).toBe('00:00:01');
    expect(countdownTo(target, syriaClock(instant('2027-02-08', '18:12:59.900')).minute)).toBe('00:00:01');
    expect(countdownTo(target, syriaClock(instant('2027-02-08', '18:13:00')).minute)).toBe('00:00:00');
  });
});

describe('live or replay', () => {
  const at = (date: string, time: string) => {
    const clock = syriaClock(instant(date, time));
    const { day, live, isToday } = waveMoment(days, clock.date, clock.minute);
    return [day.date, live, isToday];
  };

  it('replays the first day before Ramadan and the last one after it', () => {
    expect(at('2026-12-23', '18:00:00')).toEqual(['2027-02-08', false, false]);
    expect(at('2027-02-07', '23:59:59')).toEqual(['2027-02-08', false, false]);
    expect(at('2027-03-09', '00:00:00')).toEqual(['2027-03-08', false, false]);
  });

  it('is live from midnight in Syria until that evening is over, then opens the next day', () => {
    expect(at('2027-02-08', '00:00:00')).toEqual(['2027-02-08', true, true]);
    expect(at('2027-02-08', '18:15:00')).toEqual(['2027-02-08', true, true]);
    expect(at('2027-02-08', '19:00:00')).toEqual(['2027-02-08', false, true]);
    expect(at('2027-02-09', '00:00:00')).toEqual(['2027-02-09', true, true]);
  });
});
