import { minutesToLabel } from './time'
import type { PersonSchedule, SplitMapEntry, SplitMapRow } from './types'

/**
 * Label used for crew members who are between sets at a given moment — they
 * are still out there somewhere, just not committed to a stage.
 */
export const ROAMING = '(roaming)'

/**
 * Build the timeline of where everyone is through the night.
 *
 * A row is emitted at every moment the picture changes — i.e. every set start
 * and every set end across the whole crew. Within a row, people are grouped by
 * the stage they're standing at. Someone between sets lands in `(roaming)`
 * rather than disappearing, so the row always accounts for the full crew.
 *
 * Intervals are half-open (`start <= t < end`), so nobody is double-counted at
 * the instant one set ends and the next begins.
 */
export function buildSplitMap(schedules: PersonSchedule[]): SplitMapRow[] {
  const boundaries = new Set<number>()
  for (const schedule of schedules) {
    for (const set of schedule.sets) {
      boundaries.add(set.startMin)
      boundaries.add(set.endMin)
    }
  }

  const times = [...boundaries].sort((a, b) => a - b)
  const rows: SplitMapRow[] = []

  for (const timeMin of times) {
    const byStage = new Map<string, string[]>()
    let anyoneAtAStage = false

    for (const schedule of schedules) {
      // A person with no sets at all isn't part of the night — skip entirely.
      if (schedule.sets.length === 0) continue

      const active = schedule.sets.find(
        (set) => set.startMin <= timeMin && timeMin < set.endMin,
      )

      // Someone only counts as roaming *during* their night — not before their
      // first set has started, and not after their last one has ended.
      const firstStart = schedule.sets[0].startMin
      const lastEnd = schedule.sets[schedule.sets.length - 1].endMin
      if (!active && (timeMin < firstStart || timeMin >= lastEnd)) continue

      const key = active ? active.stage : ROAMING
      if (active) anyoneAtAStage = true

      const group = byStage.get(key)
      if (group) group.push(schedule.person)
      else byStage.set(key, [schedule.person])
    }

    // Nothing happening at this boundary — no row worth showing.
    if (!anyoneAtAStage) continue

    // Real stages first (chronological interest), roaming last.
    const groups: SplitMapEntry[] = [...byStage.entries()]
      .map(([stage, people]) => ({ stage, people }))
      .sort((a, b) => {
        if (a.stage === ROAMING) return 1
        if (b.stage === ROAMING) return -1
        return a.stage.localeCompare(b.stage)
      })

    rows.push({
      timeMin,
      timeLabel: minutesToLabel(timeMin),
      groups,
      isSplit: groups.length > 1,
    })
  }

  return rows
}
