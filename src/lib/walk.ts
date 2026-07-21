import type { Stage, WalkTimes } from './types'

/** Applied when the matrix says nothing about a pair of stages. */
export const DEFAULT_WALK_MINUTES = 10

/**
 * Walk time between two stages in minutes.
 *
 * The matrix is treated as symmetric, so it only has to be authored one way
 * round. Staying put costs nothing; anything unlisted costs the default.
 */
export function getWalkTime(walkTimes: WalkTimes, from: Stage, to: Stage): number {
  if (from === to) return 0
  return walkTimes[from]?.[to] ?? walkTimes[to]?.[from] ?? DEFAULT_WALK_MINUTES
}
