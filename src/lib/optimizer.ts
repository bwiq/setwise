import { forEachNonOverlappingCombination } from './combinations'
import { scoreCombination } from './scoring'
import type {
  CrewPrefs,
  PersonName,
  PersonSchedule,
  ScheduleSet,
  WalkTimes,
} from './types'

/**
 * Brute-force the highest-scoring non-overlapping night for one person.
 *
 * Only artists they rated are candidates. Every non-overlapping selection of
 * those is scored and the best kept — fine for realistic inputs, since the
 * search is 2ⁿ over *rated* sets, not the whole lineup.
 */
export function optimizePersonSchedule(
  person: PersonName,
  lineup: ScheduleSet[],
  prefs: CrewPrefs,
  walkTimes: WalkTimes,
): PersonSchedule {
  const ratings = prefs[person] ?? {}

  const candidates = lineup
    .filter((set) => ratings[set.artist] != null)
    .sort((a, b) => a.startMin - b.startMin)

  // The empty night scores 0; any single set scores at least 1, so this
  // baseline only survives when the person rated nothing in the lineup.
  let bestSets: ScheduleSet[] = []
  let bestScore = 0

  forEachNonOverlappingCombination(candidates, (combo) => {
    const score = scoreCombination(combo, ratings, walkTimes)

    // Ties go to the fuller night — same points, more music.
    if (score > bestScore || (score === bestScore && combo.length > bestSets.length)) {
      bestScore = score
      bestSets = [...combo]
    }
  })

  return { person, sets: bestSets, score: bestScore }
}

/** Optimize every member of the crew, in the order they appear in the prefs. */
export function optimizeCrew(
  lineup: ScheduleSet[],
  prefs: CrewPrefs,
  walkTimes: WalkTimes,
): PersonSchedule[] {
  return Object.keys(prefs).map((person) =>
    optimizePersonSchedule(person, lineup, prefs, walkTimes),
  )
}
