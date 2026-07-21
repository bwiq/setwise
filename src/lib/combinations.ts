import type { ScheduleSet } from './types'

/**
 * Walk every non-overlapping selection of `sets`, handing each one to `visit`.
 *
 * `sets` must already be sorted by `startMin`. Because of that ordering, a new
 * set only has to clear the most recently chosen one: chosen ends strictly
 * increase along the chain, so `start >= last.end` transitively clears
 * everything picked earlier.
 *
 * Combinations are streamed rather than collected — there are 2ⁿ of them and
 * the optimizer only ever needs one at a time.
 *
 * Note the empty selection is visited too, and non-maximal selections are kept:
 * a 1-rated set is worth +1 but can drag in a −3 walk penalty, so dropping it
 * is sometimes the better night.
 */
export function forEachNonOverlappingCombination(
  sets: ScheduleSet[],
  visit: (combo: ScheduleSet[]) => void,
): void {
  const chosen: ScheduleSet[] = []

  function walk(index: number): void {
    if (index === sets.length) {
      visit(chosen)
      return
    }

    // Skip this set.
    walk(index + 1)

    // Take it, if it starts after the last one we committed to.
    const last = chosen[chosen.length - 1]
    if (!last || sets[index].startMin >= last.endMin) {
      chosen.push(sets[index])
      walk(index + 1)
      chosen.pop()
    }
  }

  walk(0)
}
