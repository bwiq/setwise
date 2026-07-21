import type { Conflict, ScheduleSet } from './types'

/** Minutes two sets overlap by. Zero or negative means no clash. */
export function overlapMinutes(a: ScheduleSet, b: ScheduleSet): number {
  return Math.min(a.endMin, b.endMin) - Math.max(a.startMin, b.startMin)
}

/** True when two sets genuinely collide. Back-to-back sets do not count. */
export function overlaps(a: ScheduleSet, b: ScheduleSet): boolean {
  return overlapMinutes(a, b) > 0
}

/**
 * Every pair of overlapping sets in the lineup, worst clash first.
 *
 * O(n²) over the lineup, which is nothing for a realistic festival day.
 */
export function findConflicts(lineup: ScheduleSet[]): Conflict[] {
  const conflicts: Conflict[] = []

  for (let i = 0; i < lineup.length; i++) {
    for (let j = i + 1; j < lineup.length; j++) {
      const overlap = overlapMinutes(lineup[i], lineup[j])
      if (overlap > 0) {
        conflicts.push({ a: lineup[i], b: lineup[j], overlapMinutes: overlap })
      }
    }
  }

  return conflicts.sort(
    (x, y) => y.overlapMinutes - x.overlapMinutes || x.a.startMin - y.a.startMin,
  )
}
