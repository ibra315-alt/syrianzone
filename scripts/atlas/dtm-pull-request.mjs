// Writes the text of the pull request that brings a new DTM round: the
// national figures before and after, the governorates that moved a lot, and
// what the reviewer must do.
//
//   node scripts/atlas/dtm-pull-request.mjs <vitest report.json> [changed dtm-history files]
//
// Compares the two newest `dtm/round-N` snapshots and prints Markdown.
// .github/workflows/atlas-refresh.yml runs it after the fetchers.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DTM_DIR } from './fetch-dtm.mjs'
import { parseCsv } from './lib/text.mjs'

/** `DatasetImporter::LARGE_CHANGE_PERCENT`: a governorate that moves more stops the import. */
const LARGE_CHANGE_PERCENT = 15
/**
 * The tests that hold the current round's figures, by the start of their name:
 * a new round fails them. Any other failure is a fault, also in these files.
 */
export const PINNED = {
  'scripts/atlas/build-towns.test.ts': [
    'counts every surveyed person once',
    'lists the most returned-to towns',
    'does not say the light is back where it only flickers',
    'tells Maarrat al-Numan',
  ],
  'scripts/atlas/dtm-history.test.ts': ['holds rounds 2 to 19'],
  'resources/js/Domain/atlas/topTowns.test.ts': ['knows the atlas units by their own ids'],
  'resources/js/Domain/atlas/towns.test.ts': ['gives its news, then the address of its page'],
}
const FIGURES = {
  total_population: 'Population',
  idps: 'Displaced people',
  idp_returnees: 'Returned from displacement inside Syria',
  arrivals_origin: 'Returned from abroad to their own place',
  arrivals_elsewhere: 'Came from abroad to another place',
}

const count = (value) => value.toLocaleString('en')
const signed = (value, text) => `${value > 0 ? '+' : ''}${text}`
const percent = (was, now) => ((now - was) / was) * 100
const percentText = (was, now) => signed(now - was, `${percent(was, now).toFixed(1)} %`)

/** The failed tests of a Vitest JSON report; a file that did not load is one. */
export function failedTests(report, root) {
  return report.testResults.flatMap(({ name, status, message, assertionResults }) => {
    const file = name.replaceAll('\\', '/').replace(`${root.replaceAll('\\', '/')}/`, '')
    const failed = assertionResults.filter((test) => test.status === 'failed')
    if (status === 'failed' && !failed.length) return [{ file, name: 'did not run', message: message.split('\n')[0] }]

    return failed.map((test) => ({ file, name: test.fullName, message: test.failureMessages[0].split('\n')[0] }))
  })
}

const testLine = ({ file, name, message }) => `- \`${file}\`: ${name} (\`${message.replaceAll('`', "'")}\`)`

/** The Markdown text; `before` and `after` are `{ provenance, rows }` of two rounds, `history` the changed files of earlier ones. */
export function pullRequest(before, after, governorates, failed, history = []) {
  const [was, now] = [before.provenance, after.provenance]
  const population = ({ rows }, { pcode }) => rows.reduce((sum, row) => sum + (row.admin1_pcode === pcode ? Number(row.total_population) : 0), 0)
  const moved = governorates
    .map((governorate) => ({ name: governorate.name_en, from: population(before, governorate), to: population(after, governorate) }))
    .filter(({ from, to }) => Math.abs(percent(from, to)) > LARGE_CHANGE_PERCENT)
  const isPinned = ({ file, name }) => PINNED[file]?.some((start) => name.includes(start))
  const pinned = failed.filter(isPinned)
  const faults = failed.filter((test) => !isPinned(test))
  const earlier = [...new Set(history.map((path) => Number(/round-(\d+)/.exec(path)[1])))].sort((a, b) => a - b)

  return [
    `IOM has published round ${now.round} of its survey of Syria (${now.reference_period}). This pull request adds its figures. Nothing on the site changes until a person approves and merges it.`,
    '',
    `| | Round ${was.round} (${was.reference_period}) | Round ${now.round} (${now.reference_period}) | Change |`,
    '|---|---|---|---|',
    ...Object.entries(FIGURES).map(([key, label]) => {
      const [from, to] = [was.totals[key], now.totals[key]]

      return `| ${label} | ${count(from)} | ${count(to)} | ${signed(to - from, count(to - from))} (${percentText(from, to)}) |`
    }),
    `| Places surveyed | ${count(was.locations)} | ${count(now.locations)} | ${signed(now.locations - was.locations, count(now.locations - was.locations))} |`,
    '',
    ...(now.year_to_date === was.year_to_date ? [] : [`The “this year” figures now cover ${now.year_to_date}, not ${was.year_to_date}, so they start again from a low number.`, '']),
    ...(moved.length
      ? [
          `These governorates’ population moved more than ${LARGE_CHANGE_PERCENT} %. Find the reason in IOM’s summary and write it here; the import on production needs \`--accept-large-changes\`:`,
          '',
          ...moved.map(({ name, from, to }) => `- ${name}: ${count(from)} → ${count(to)} (${percentText(from, to)})`),
        ]
      : [`No governorate’s population moved more than ${LARGE_CHANGE_PERCENT} %.`]),
    ...(earlier.length ? ['', `Earlier rounds changed too: ${earlier.join(', ')}. IOM revised them, or the new round places some locations in another district. Read their changes under \`dtm-history/\`.`] : []),
    '',
    '## Before you approve',
    '',
    `1. Compare the table with IOM’s own summary: ${now.landing_url}`,
    `2. Update the tests that hold round ${was.round}’s figures. They fail on purpose, so that a person confirms the new ones. Take the national totals from IOM’s summary, not from the files in this pull request.`,
    '3. Press “Approve workflows to run”, so the full checks start.',
    '4. Mark the pull request as ready and merge it.',
    '5. After the deploy, import the round on production: `docs/runbooks/atlas-data-refresh.md`, step 5.',
    '',
    `Failing on purpose: \`tests/Feature/Atlas/AtlasImportSnapshotsTest.php\` (PHP, not run here)${pinned.length ? ' and' : '.'}`,
    '',
    ...pinned.map(testLine),
    ...(faults.length ? ['', '**Not expected.** These tests do not wait for new figures, so something is broken. Do not merge before it is fixed:', '', ...faults.map(testLine)] : []),
    '',
  ].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (name) => ({
    provenance: JSON.parse(readFileSync(join(DTM_DIR, name, 'provenance.json'), 'utf8')),
    rows: parseCsv(readFileSync(join(DTM_DIR, name, 'locations.csv'), 'utf8')),
  })
  const [before, after] = readdirSync(DTM_DIR).sort((a, b) => Number(a.slice(6)) - Number(b.slice(6))).slice(-2).map(read)
  const governorates = JSON.parse(readFileSync('resources/data/governorates.json', 'utf8'))
  const report = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  console.log(pullRequest(before, after, governorates, failedTests(report, process.cwd()), process.argv.slice(3)))
}
