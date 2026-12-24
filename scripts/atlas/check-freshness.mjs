// Tells which atlas sources have a newer release than the committed snapshot.
//
//   node scripts/atlas/check-freshness.mjs
//
// Prints one line per source and exits 1 when any is stale, 2 when one could
// not be read. .github/workflows/atlas-refresh.yml runs it every week and reads
// those lines; a person runs the fetchers it cannot
// (docs/runbooks/atlas-data-refresh.md). It needs the network, so it never
// belongs in the gate. The official administrative
// divisions have their own check: scripts/atlas/check-admin-divisions.mjs.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lastCompleteMonth, CLIMATE_DIR } from './fetch-climate.mjs'
import { DATASET as DTM_DATASET, DTM_DIR } from './fetch-dtm.mjs'
import { DATASET as RAINFALL_DATASET, RAINFALL_DIR, RESOURCE_NAME } from './fetch-rainfall.mjs'
import { newestRound } from './lib/dtm.mjs'
import { packageShow } from './lib/hdx.mjs'

const NIGHTS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'resources', 'data', 'atlas-nights.json')
const NASA = 'https://ladsweb.modaps.eosdis.nasa.gov/archive/allData/5200/VNP46A3'
/** NASA's tiles over Syria. */
const TILES = ['h21v05', 'h22v05']

/** The newest snapshot folder of a source (folder names sort by date or round), with its provenance. */
export function newestSnapshot(dir, sortKey = (name) => name) {
  if (!existsSync(dir)) return null
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'provenance.json')))
    .map((entry) => entry.name)
    .sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0))
  const name = names.at(-1)

  return name ? { name, provenance: JSON.parse(readFileSync(join(dir, name, 'provenance.json'), 'utf8')) } : null
}

/** The day of the year of a UTC date, as NASA writes it: `305`. */
const dayOfYear = (date) => String((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000).padStart(3, '0')

/**
 * The newest month of night lights NASA has published after `have`, up to
 * `until` (both `YYYY-MM`), or `have` itself. A month counts once both tiles
 * are there and were made after it ended: NASA made November 2026 on the 13th,
 * and such a file lacks half its nights. Those months are listed in `early`.
 * The month of `have` is read too: if even that one is gone, NASA has moved
 * the archive.
 */
export async function newestNight(have, until) {
  const early = []
  let ym = have
  const [year, month] = have.split('-').map(Number)
  for (let i = -1; ; i++) {
    const first = new Date(Date.UTC(year, month + i, 1))
    const name = first.toISOString().slice(0, 7)
    if (name > until) return { ym, early }
    const url = `${NASA}/${first.getUTCFullYear()}/${dayOfYear(first)}.json`
    const response = await fetch(url)
    if (response.status === 404 && i >= 0) continue
    if (!response.ok) throw new Error(`GET ${url} → HTTP ${response.status}`)
    const files = (await response.json()).content.map((file) => file.name)
    // VNP46A3.A2026274.h21v05.002.2026315140614.h5: the last number is the year, day and time it was made.
    const made = TILES.map((tile) => files.find((file) => file.includes(`.${tile}.`))?.split('.')[4].slice(0, 7))
    if (made.includes(undefined)) continue
    const next = new Date(Date.UTC(year, month + i + 1, 1))
    if (made.every((day) => day >= `${next.getUTCFullYear()}${dayOfYear(next)}`)) ym = name
    else early.push(name)
  }
}

const roundNumber = (name) => String(Number(name.replace('round-', ''))).padStart(6, '0')

async function main() {
  // Each line is printed as it is read: a source that does not answer hides none before it.
  const report = ({ source, stale, text }) => {
    console.log(`${stale ? 'STALE' : 'ok   '} ${source.padEnd(9)} ${text}`)
    if (stale) process.exitCode = 1
  }

  const dtm = newestSnapshot(DTM_DIR, roundNumber)
  const dtmRemote = newestRound((await packageShow(DTM_DATASET)).resources)
  report({
    source: 'dtm',
    stale: !dtm || dtmRemote.round > dtm.provenance.round,
    text: `snapshot round ${dtm?.provenance.round ?? 'none'}, HDX has round ${dtmRemote.round} (${dtmRemote.period}) → node scripts/atlas/fetch-dtm.mjs`,
  })

  const rainfall = newestSnapshot(RAINFALL_DIR)
  const resource = (await packageShow(RAINFALL_DATASET)).resources.find((item) => item.name === RESOURCE_NAME)
  report({
    source: 'rainfall',
    stale: !rainfall || !resource || resource.last_modified > rainfall.provenance.resource_last_modified,
    text: `snapshot to the dekad of ${rainfall?.name ?? 'none'} (file of ${rainfall?.provenance.resource_last_modified?.slice(0, 10) ?? '—'}), HDX file of ${resource?.last_modified?.slice(0, 10) ?? 'missing'} → node scripts/atlas/fetch-rainfall.mjs`,
  })

  const climate = newestSnapshot(CLIMATE_DIR)
  const month = lastCompleteMonth()
  report({
    source: 'climate',
    stale: !climate || climate.name < month,
    text: `snapshot to ${climate?.name ?? 'none'}, ERA5 has ${month} → node scripts/atlas/fetch-climate.mjs`,
  })

  console.log('Admin divisions: node scripts/atlas/check-admin-divisions.mjs')

  const have = JSON.parse(readFileSync(NIGHTS, 'utf8')).months.at(-1).ym
  const nights = await newestNight(have, month)
  const early = nights.early.length ? ` (${nights.early.join(', ')} was made before the month ended, so it is not counted)` : ''
  report({
    source: 'nights',
    stale: nights.ym > have,
    text: `snapshot to ${have}, NASA has ${nights.ym}${early} → docs/modules/atlas.md § Stage and review a continuity refresh`,
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(2)
  })
}
