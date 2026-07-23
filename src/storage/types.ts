/**
 * Storage-layer types. These wrap the pure domain `Festival` (from `lib/types`)
 * with the bookkeeping the on-device store needs — provenance, seed tracking,
 * and edit timestamps — without leaking any of it back into `lib/`.
 */

import type { Festival } from '../lib/types'

/**
 * The current shape of the persisted `Festival`. Bumped only when the `Festival`
 * type itself changes in a way that needs migrating on read — distinct from the
 * IndexedDB database version, which governs object stores and indexes.
 */
export const SCHEMA_VERSION = 1

/**
 * Where a stored festival came from.
 *
 * - `bundled` — seeded from a file in `src/data/festivals/`. Eligible to be
 *   fast-forwarded when that file later changes.
 * - `imported` — brought in from another device (paste / file / AirDrop).
 * - `created` — authored from scratch in the app.
 *
 * Only `bundled` copies are ever auto-updated from the registry; the other two
 * are the user's own and are never silently overwritten.
 */
export type FestivalOrigin = 'bundled' | 'imported' | 'created'

/**
 * One festival as persisted. The `Festival` is the aggregate root — days,
 * walk times and crew prefs all live inside it, so a single `put` writes an
 * entire festival and there are no cross-store transactions to get wrong.
 *
 * The two edit timestamps split ownership: `crewPrefs` is the user's data,
 * everything else is festival *facts*. That split is what lets the seeder
 * deliver official set times without stepping on ratings — see `seed.ts`.
 */
export interface StoredFestival {
  /** Festival slug — the object store's keyPath. */
  id: string
  schemaVersion: number
  festival: Festival
  origin: FestivalOrigin
  /**
   * Fingerprint of the bundled file this was last seeded/reconciled from, or
   * `null` for `imported`/`created` festivals that never came from a bundle.
   */
  seedFingerprint: string | null
  /** Set when the user edits lineup, stages, times or walk times. Null = pristine. */
  factsModifiedAt: number | null
  /** Set when the user edits crew ratings. Null = pristine. */
  prefsModifiedAt: number | null
  createdAt: number
}

/** The last (festival, day) the user was looking at, restored on next launch. */
export interface LastSelection {
  festivalId: string
  dayId: string
}

/** Recorded when a bundled update can't be auto-applied because facts were edited. */
export interface PendingSeed {
  /** Fingerprint of the bundled version waiting to be applied. */
  fingerprint: string
  /** When the conflict was first detected. */
  detectedAt: number
  /** True once the user has chosen to keep their own version for this fingerprint. */
  declined?: boolean
}

/**
 * What the seeder did on launch, for the UI to turn into banners.
 *
 * `facts-updated-prefs-kept` and `update-pending` are the two the user should
 * actually hear about; `seeded` and `fast-forwarded` are silent housekeeping.
 */
export type SeedEvent =
  | { kind: 'seeded'; festivalId: string }
  | { kind: 'fast-forwarded'; festivalId: string }
  | { kind: 'facts-updated-prefs-kept'; festivalId: string; name: string }
  | { kind: 'update-pending'; festivalId: string; name: string }
