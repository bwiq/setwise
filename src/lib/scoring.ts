import { getWalkTime } from './walk'
import type { ArtistName, ScheduleSet, WalkTimes } from './types'

/** Points lost per transition the crew cannot physically make in time. */
export const RUSHED_TRANSITION_PENALTY = 3

/**
 * Score one non-overlapping selection.
 *
 * Ratings are squared so must-sees dominate: a 5 is worth 25, a 1 is worth 1.
 * That is what makes the optimizer fight to keep a 5 rather than trade it for
 * a pile of 2s. Each transition the walk time can't cover costs 3 points.
 *
 * `combo` is assumed sorted by `startMin` and to contain only artists present
 * in `ratings` — both guaranteed by `optimizePersonSchedule`.
 */
export function scoreCombination(
  combo: ScheduleSet[],
  ratings: Record<ArtistName, number>,
  walkTimes: WalkTimes,
): number {
  let score = 0

  for (const set of combo) {
    const rating = ratings[set.artist] ?? 0
    score += rating * rating
  }

  for (let i = 1; i < combo.length; i++) {
    const previous = combo[i - 1]
    const current = combo[i]
    const gap = current.startMin - previous.endMin
    const walk = getWalkTime(walkTimes, previous.stage, current.stage)

    // A gap exactly equal to the walk is makeable — you just don't stop for a drink.
    if (walk > gap) score -= RUSHED_TRANSITION_PENALTY
  }

  return score
}
