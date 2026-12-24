import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ES module, shared with `node scripts/atlas/dtm-pull-request.mjs`
import { failedTests, PINNED, pullRequest } from './dtm-pull-request.mjs';

/** The text a reviewer reads on the pull request of a new DTM round. */

const row = (admin1: string, population: number) => ({ admin1_pcode: admin1, total_population: String(population) });
const totals = { total_population: 2000, idps: 500, idp_returnees: 300, arrivals_origin: 100, arrivals_elsewhere: 10 };
const before = {
  provenance: { round: 20, reference_period: '2026-09', year_to_date: 2026, landing_url: 'https://data.humdata.org/dataset/dtm', locations: 2, totals },
  rows: [row('SY01', 1000), row('SY02', 600), row('SY02', 400)],
};
const after = {
  provenance: { ...before.provenance, round: 21, reference_period: '2026-10', totals: { ...totals, total_population: 2150, idps: 450 } },
  rows: [row('SY01', 1150), row('SY02', 1000)],
};
const governorates = [{ pcode: 'SY01', name_en: 'Damascus' }, { pcode: 'SY02', name_en: 'Aleppo' }];

describe('the pull request of a new round', () => {
  it('shows the national figures before and after', () => {
    const text = pullRequest(before, after, governorates, []);
    expect(text).toContain('| | Round 20 (2026-09) | Round 21 (2026-10) | Change |');
    expect(text).toContain('| Population | 2,000 | 2,150 | +150 (+7.5 %) |');
    expect(text).toContain('| Displaced people | 500 | 450 | -50 (-10.0 %) |');
    expect(text).toContain('| Returned from abroad to their own place | 100 | 100 | 0 (0.0 %) |');
    expect(text).toContain('https://data.humdata.org/dataset/dtm');
  });

  it('names a governorate only when it moved more than 15 %, the importer’s own limit', () => {
    expect(pullRequest(before, after, governorates, [])).toContain('No governorate’s population moved more than 15 %');
    const text = pullRequest(before, { ...after, rows: [row('SY01', 1151), row('SY02', 1000)] }, governorates, []);
    expect(text).toContain('- Damascus: 1,000 → 1,151 (+15.1 %)');
    expect(text).not.toContain('- Aleppo');
    expect(text).toContain('--accept-large-changes');
  });

  it('says when «this year» has become another year', () => {
    expect(pullRequest(before, after, governorates, [])).not.toContain('this year');
    const january = { ...after, provenance: { ...after.provenance, year_to_date: 2027 } };
    expect(pullRequest(before, january, governorates, [])).toContain('The “this year” figures now cover 2027, not 2026');
  });

  it('keeps the tests that hold the old figures apart from a real fault, even in one file', () => {
    const file = 'scripts/atlas/build-towns.test.ts';
    const text = pullRequest(before, after, governorates, [
      { file, name: 'the towns data counts every surveyed person once, with a city’s neighbourhoods added up', message: 'expected 1 to be 2' },
      { file, name: 'the towns data never lists two towns a reader could not tell apart', message: 'boom' },
    ]);
    const [expected, fault] = text.split('Not expected');
    expect(expected).toContain('- `scripts/atlas/build-towns.test.ts`: the towns data counts every surveyed person once, with a city’s neighbourhoods added up (`expected 1 to be 2`)');
    expect(expected).not.toContain('never lists two towns');
    expect(fault).toContain('- `scripts/atlas/build-towns.test.ts`: the towns data never lists two towns a reader could not tell apart (`boom`)');
    expect(pullRequest(before, after, governorates, [])).not.toContain('Not expected');
  });
});

it('knows by name only tests that exist, so a renamed one is not mistaken for a fault', () => {
  for (const [file, names] of Object.entries(PINNED as Record<string, string[]>)) {
    const source = readFileSync(file, 'utf8');
    for (const name of names) expect(source, `${file}: ${name}`).toContain(`it('${name}`);
  }
});

it('says when figures of earlier rounds changed too', () => {
  expect(pullRequest(before, after, governorates, [])).not.toContain('Earlier rounds');
  const text = pullRequest(before, after, governorates, [], ['storage/app/seed_data/atlas/dtm-history/round-4/units.csv', 'storage/app/seed_data/atlas/dtm-history/round-4/provenance.json', 'storage/app/seed_data/atlas/dtm-history/round-12/units.csv']);
  expect(text).toContain('Earlier rounds changed too: 4, 12.');
});

describe('the failed tests of a Vitest report', () => {
  it('are read with the first line of their message, and a file that did not load counts', () => {
    const report = {
      testResults: [
        { name: '/repo/scripts/a.test.ts', status: 'failed', message: '', assertionResults: [
          { status: 'passed', fullName: 'fine', failureMessages: [] },
          { status: 'failed', fullName: 'a figure', failureMessages: ['AssertionError: expected 1 to be 2\n    at x.ts:1'] },
        ] },
        { name: '/repo/scripts/b.test.ts', status: 'failed', message: 'Cannot find module\nstack', assertionResults: [] },
        { name: '/repo/scripts/c.test.ts', status: 'passed', message: '', assertionResults: [{ status: 'passed', fullName: 'ok', failureMessages: [] }] },
      ],
    };
    expect(failedTests(report, '/repo')).toEqual([
      { file: 'scripts/a.test.ts', name: 'a figure', message: 'AssertionError: expected 1 to be 2' },
      { file: 'scripts/b.test.ts', name: 'did not run', message: 'Cannot find module' },
    ]);
  });
});
