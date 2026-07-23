import type { CrewPrefs, ScheduleSet, WalkTimes } from './types'

/** Anything longer than this is almost certainly a typo, not a DJ set. */
const IMPLAUSIBLE_SET_MINUTES = 6 * 60

/**
 * Shout about data problems that would otherwise fail silently.
 *
 * These are the mistakes that cost you a set in real life: an artist name
 * misspelled in a festival's `crewPrefs` simply drops out of that person's
 * options with no error, and a swapped start/end time turns into a set that
 * spans the whole night and swallows the optimizer.
 *
 * Warnings only — never throws, never blocks the render.
 */
export function warnAboutData(
  lineup: ScheduleSet[],
  prefs: CrewPrefs,
  walkTimes: WalkTimes,
): string[] {
  const warnings: string[] = []
  const artists = new Set(lineup.map((set) => set.artist))
  const stages = new Set(lineup.map((set) => set.stage))

  for (const set of lineup) {
    const duration = set.endMin - set.startMin
    if (duration > IMPLAUSIBLE_SET_MINUTES) {
      warnings.push(
        `"${set.artist}" runs ${Math.round(duration / 60)}h (${set.start}–${set.end}) — are the start and end swapped?`,
      )
    }
  }

  for (const [person, ratings] of Object.entries(prefs)) {
    for (const artist of Object.keys(ratings)) {
      if (!artists.has(artist)) {
        warnings.push(
          `${person} rated "${artist}", who isn't in the lineup — check the spelling.`,
        )
      }
    }
  }

  const stageList = [...stages]
  for (let i = 0; i < stageList.length; i++) {
    for (let j = i + 1; j < stageList.length; j++) {
      const a = stageList[i]
      const b = stageList[j]
      const known = walkTimes[a]?.[b] != null || walkTimes[b]?.[a] != null
      if (!known) {
        warnings.push(`No walk time between "${a}" and "${b}" — assuming 10 minutes.`)
      }
    }
  }

  return warnings
}
