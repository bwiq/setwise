/**
 * Prints the full resolver output to the terminal — the CLI counterpart to the
 * web UI, and the fastest way to check that a data edit did what you expected.
 *
 *   npm run smoke                              every festival, every day
 *   npm run smoke -- edc-orlando-2026          one festival, every day
 *   npm run smoke -- edc-orlando-2026 fri      one day
 *
 * Running it bare is also the registry's smoke test: every festival gets
 * normalized, validated and optimized, so a typo in a new JSON file surfaces
 * here before it reaches the picker.
 */

import { findConflicts } from '../src/lib/conflicts'
import { optimizeCrew } from '../src/lib/optimizer'
import { buildSplitMap } from '../src/lib/splitMap'
import { minutesToLabel, normalizeLineup } from '../src/lib/time'
import { warnAboutData } from '../src/lib/validate'
import type { Festival, FestivalDay } from '../src/lib/types'

import { FESTIVALS } from '../src/data/festivals'

const [festivalId, dayId] = process.argv.slice(2)

const festivals = festivalId
  ? FESTIVALS.filter((festival) => festival.id === festivalId)
  : FESTIVALS

if (festivals.length === 0) {
  console.error(`Unknown festival "${festivalId}". Available:`)
  for (const festival of FESTIVALS) console.error(`  ${festival.id}`)
  process.exit(1)
}

for (const festival of festivals) {
  const days = dayId ? festival.days.filter((day) => day.id === dayId) : festival.days

  if (days.length === 0) {
    console.error(`Unknown day "${dayId}" for "${festival.id}". Available:`)
    for (const day of festival.days) console.error(`  ${day.id}`)
    process.exit(1)
  }

  for (const day of days) report(festival, day)
}

function report(festival: Festival, day: FestivalDay): void {
  console.log(`\n${'='.repeat(66)}`)
  console.log(`${festival.name} ${festival.year} — ${day.label} (${day.date})`)
  console.log(`data: ${festival.dataStatus} — ${festival.dataNote}`)
  console.log('='.repeat(66))

  if (day.lineup.length === 0) {
    console.log('\nNo sets authored for this day yet.')
    return
  }

  const lineup = normalizeLineup(day.lineup)
  const { walkTimes, crewPrefs } = festival

  // Ratings are festival-wide but the resolver only ever sees one day, so
  // spelling has to be checked against the whole weekend. Validate per-day and
  // every Saturday artist looks like a typo on the Friday view.
  const wholeFestival = normalizeLineup(festival.days.flatMap((each) => each.lineup))

  const warnings = warnAboutData(wholeFestival, crewPrefs, walkTimes)
  if (warnings.length > 0) {
    console.log('\n=== WARNINGS ===')
    for (const warning of warnings) console.log(`  ${warning}`)
  }

  console.log('\n=== CONFLICTS IN LINEUP ===')
  const conflicts = findConflicts(lineup)
  if (conflicts.length === 0) console.log('  none')
  for (const conflict of conflicts) {
    console.log(
      `  ${conflict.a.artist} (${conflict.a.stage}) vs ${conflict.b.artist} (${conflict.b.stage}) — ${conflict.overlapMinutes} min overlap`,
    )
  }

  console.log('\n=== OPTIMIZED SCHEDULES ===')
  const schedules = optimizeCrew(lineup, crewPrefs, walkTimes)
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
}
