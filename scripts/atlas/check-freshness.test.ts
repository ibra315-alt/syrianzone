import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error plain ES module, shared with `node scripts/atlas/check-freshness.mjs`
import { newestNight } from './check-freshness.mjs';

/** NASA's monthly night lights: which months of Syria's two tiles are published and complete. */

afterEach(() => vi.unstubAllGlobals());

const tile = (day: string, name: string, made: string) => ({ name: `VNP46A3.A${day}.${name}.002.${made}120000.h5` });

/** NASA's folder listings by `<year>/<day>`; a folder that is not there answers 404. */
function serve(folders: Record<string, { name: string }[]>) {
  vi.stubGlobal('fetch', async (url: string) => {
    const content = folders[/VNP46A3\/(\d{4}\/\d{3})\.json$/.exec(url)?.[1] ?? ''];

    return content ? Response.json({ content }) : new Response('Page Not Found', { status: 404 });
  });
}

const october = [tile('2026274', 'h21v05', '2026315'), tile('2026274', 'h22v05', '2026315')];
const september = [tile('2026244', 'h21v05', '2026291'), tile('2026244', 'h22v05', '2026291')];

describe('the newest month of night lights', () => {
  it('is the newest one NASA has published up to the last complete month', async () => {
    serve({ '2026/244': september, '2026/274': october, '2026/305': [tile('2026305', 'h21v05', '2026344'), tile('2026305', 'h22v05', '2026344')] });
    expect(await newestNight('2026-09', '2026-12')).toEqual({ ym: '2026-11', early: [] });
  });

  it('stays the snapshot’s own month while nothing newer is out', async () => {
    serve({ '2026/274': october });
    expect(await newestNight('2026-10', '2026-11')).toEqual({ ym: '2026-10', early: [] });
  });

  it('counts the days of a leap year and crosses into the next year', async () => {
    serve({ '2027/335': [tile('2027335', 'h21v05', '2028010'), tile('2027335', 'h22v05', '2028010')], '2028/061': [tile('2028061', 'h21v05', '2028101'), tile('2028061', 'h22v05', '2028101')] });
    expect(await newestNight('2027-12', '2028-03')).toEqual({ ym: '2028-03', early: [] });
  });

  it('is not a month with only one of Syria’s two tiles', async () => {
    serve({ '2026/274': october, '2026/305': [tile('2026305', 'h21v05', '2026344'), tile('2026305', 'h20v05', '2026344')] });
    expect(await newestNight('2026-10', '2026-11')).toEqual({ ym: '2026-10', early: [] });
  });

  it('is not a month NASA made before it ended, and says which: November 2026 dates from the 13th', async () => {
    serve({ '2026/274': october, '2026/305': [tile('2026305', 'h21v05', '2026317'), tile('2026305', 'h22v05', '2026317')] });
    expect(await newestNight('2026-10', '2026-11')).toEqual({ ym: '2026-10', early: ['2026-11'] });
  });

  it('fails when NASA does not answer, rather than calling the snapshot fresh', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 503 }));
    await expect(newestNight('2026-10', '2026-11')).rejects.toThrow('HTTP 503');
  });

  it('fails when even the snapshot’s own month is gone: NASA moved the archive, which is not «nothing new»', async () => {
    serve({});
    await expect(newestNight('2026-10', '2026-11')).rejects.toThrow('2026/274.json → HTTP 404');
  });
});
