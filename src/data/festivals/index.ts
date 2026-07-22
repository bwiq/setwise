/**
 * The festival registry — the app's list of everywhere the crew might go.
 *
 * # Adding a festival
 *
 * 1. Drop a JSON file in this folder shaped like the ones already here
 *    (see the `Festival` type in `src/lib/types.ts` for the full contract).
 * 2. Import it below and add it to `FESTIVALS`.
 *
 * That's the whole process — nothing else in the app is festival-specific.
 * Order here is the order the picker shows them in, so keep the ones you're
 * actually going to near the top.
 */

import type { Festival } from '../../lib/types'

import edcOrlando2026 from './edc-orlando-2026.json'
import shakyKnees2026 from './shaky-knees-2026.json'
import sampleBassNight from './sample-bass-night.json'

/**
 * The casts are the one place raw JSON meets the domain types. TypeScript
 * widens JSON string literals to `string`, so the union fields (`dataStatus`)
 * need the assertion — `assertRegistry` below covers what the compiler can't.
 */
export const FESTIVALS: Festival[] = [
  edcOrlando2026 as Festival,
  shakyKnees2026 as Festival,
  sampleBassNight as Festival,
]

/** Look up a festival by slug. Returns undefined for an unknown id. */
export function getFestival(id: string): Festival | undefined {
  return FESTIVALS.find((festival) => festival.id === id)
}

/** Look up one day of a festival by its id. Returns undefined if not found. */
export function getDay(festival: Festival, dayId: string) {
  return festival.days.find((day) => day.id === dayId)
}

/**
 * Fail loudly on a malformed registry rather than rendering a broken picker.
 *
 * These are authoring mistakes — a duplicated slug after copy-pasting a
 * festival file, or a day with no id — that would otherwise show up as two
 * cards that both open the same lineup.
 */
function assertRegistry(festivals: Festival[]): void {
  const seen = new Set<string>()

  for (const festival of festivals) {
    if (!festival.id) throw new Error('A festival in the registry has no id.')
    if (seen.has(festival.id)) {
      throw new Error(`Duplicate festival id "${festival.id}" in the registry.`)
    }
    seen.add(festival.id)

    if (festival.days.length === 0) {
      throw new Error(`Festival "${festival.id}" has no days.`)
    }

    const dayIds = new Set<string>()
    for (const day of festival.days) {
      if (!day.id) throw new Error(`A day of "${festival.id}" has no id.`)
      if (dayIds.has(day.id)) {
        throw new Error(`Duplicate day id "${day.id}" in "${festival.id}".`)
      }
      dayIds.add(day.id)
    }
  }
}

assertRegistry(FESTIVALS)
