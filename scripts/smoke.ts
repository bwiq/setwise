/**
 * Prints the full resolver output to the terminal — the CLI counterpart to the
 * web UI, and the fastest way to check that a data edit did what you expected.
 *
 *   npm run smoke
 */

import { findConflicts } from '../src/lib/conflicts'
import { optimizeCrew } from '../src/lib/optimizer'
import { buildSplitMap } from '../src/lib/splitMap'
import { minutesToLabel, normalizeLineup } from '../src/lib/time'
import { warnAboutData } from '../src/lib/validate'
import type { CrewPrefs, RawSet, WalkTimes } from '../src/lib/types'

import rawLineup from '../src/data/lineup.json'
import rawWalkTimes from '../src/data/walk_times.json'
import rawCrewPrefs from '../src/data/crew_prefs.json'

const lineup = normalizeLineup(rawLineup as RawSet[])
const walkTimes = rawWalkTimes as WalkTimes
const prefs = rawCrewPrefs as CrewPrefs

const warnings = warnAboutData(lineup, prefs, walkTimes)
if (warnings.length > 0) {
  console.log('=== WARNINGS ===')
  for (const warning of warnings) console.log(`  ${warning}`)
  console.log()
}

console.log('=== CONFLICTS IN LINEUP ===')
for (const conflict of findConflicts(lineup)) {
  console.log(
    `  ${conflict.a.artist} (${conflict.a.stage}) vs ${conflict.b.artist} (${conflict.b.stage}) — ${conflict.overlapMinutes} min overlap`,
  )
}

console.log('\n=== OPTIMIZED SCHEDULES ===')
const schedules = optimizeCrew(lineup, prefs, walkTimes)
for (const schedule of schedules) {
  console.log(`${schedule.person}:  (${schedule.score} pts)`)
  if (schedule.sets.length === 0) console.log('  nothing fits these ratings')
  for (const set of schedule.sets) {
    console.log(
      `  ${minutesToLabel(set.startMin)}–${minutesToLabel(set.endMin)}  ${set.artist} @ ${set.stage}`,
    )
  }
}

console.log('\n=== CREW SPLIT MAP ===')
for (const row of buildSplitMap(schedules)) {
  const groups = row.groups
    .map((group) => `${group.stage}: ${group.people.join(', ')}`)
    .join(' | ')
  const together = !row.isSplit && row.groups[0] && row.groups[0].people.length > 1
  console.log(`${row.timeLabel}  ${groups}${together ? '   [together]' : ''}`)
}
