/**
 * First-run seeding and, more interestingly, reconciling stored festivals with
 * a changed bundle on every launch.
 *
 * The problem this exists to solve is concrete and already sitting in the repo:
 * `edc-orlando-2026` ships today as `lineup-only` with no set times. One day an
 * app update will ship it `confirmed`, with the real schedule — *after* the
 * user has rated artists on their own device. "Seed only if missing" would
 * never deliver those times; "always overwrite" would delete the ratings.
 *
 * The way out is an ownership split the domain hands us for free:
 *
 *   crewPrefs  →  the user's data       (never overwritten from a bundle)
 *   everything →  festival *facts*       (updated from the bundle when safe)
 *
 * Two edit timestamps on the stored record say whether each side has been
 * touched, and the fingerprint says whether the bundle changed. Together they
 * pick one of six branches, run idempotently for every bundled festival on
 * every launch.
 */

import type { Festival } from '../lib/types'

import { getStoredFestival, putStoredFestival } from './festivals'
import { fingerprint } from './fingerprint'
import { deleteMeta, getMeta, pendingSeedKey, setMeta } from './meta'
import { SCHEMA_VERSION } from './types'
import type { PendingSeed, SeedEvent, StoredFestival } from './types'

/** Facts pristine but a non-bundled origin still counts as "don't clobber". */
function factsAreProtected(stored: StoredFestival): boolean {
  return stored.factsModifiedAt !== null || stored.origin !== 'bundled'
}

/**
 * Reconcile every bundled festival against what's on device. Safe to call on
 * each launch; returns the list of things the UI may want to announce.
 */
export async function runSeed(bundled: Festival[]): Promise<SeedEvent[]> {
  const events: SeedEvent[] = []
  const now = Date.now()

  for (let index = 0; index < bundled.length; index += 1) {
    const festival = bundled[index]
    const fp = fingerprint(festival)
    const stored = await getStoredFestival(festival.id)

    // Case 1 — nothing stored → seed it. The `+ index` keeps the registry's
    // order encoded in createdAt so the picker shows festivals as authored.
    if (!stored) {
      await putStoredFestival({
        id: festival.id,
        schemaVersion: SCHEMA_VERSION,
        festival,
        origin: 'bundled',
        seedFingerprint: fp,
        factsModifiedAt: null,
        prefsModifiedAt: null,
        createdAt: now + index,
      })
      events.push({ kind: 'seeded', festivalId: festival.id })
      continue
    }

    // Bundle unchanged since we last reconciled a bundled copy → nothing to do.
    if (stored.origin === 'bundled' && stored.seedFingerprint === fp) {
      continue
    }

    // Cases 4 & 5 — the user's facts (or a whole imported/created copy) are at
    // stake. Never auto-apply; record the pending update once per new bundle
    // fingerprint and let a banner offer the choice. The stored copy is its own
    // undo, so no snapshot or diff UI is needed here.
    if (factsAreProtected(stored)) {
      const key = pendingSeedKey(festival.id)
      const existing = await getMeta<PendingSeed>(key)
      if (!existing || existing.fingerprint !== fp) {
        await setMeta<PendingSeed>(key, { fingerprint: fp, detectedAt: now })
        events.push({ kind: 'update-pending', festivalId: festival.id, name: festival.name })
      }
      continue
    }

    // From here the facts are pristine and this is a bundled copy, so the new
    // facts are safe to take.

    // Case 3 — ratings were edited: take the bundle's facts, keep the ratings.
    // This is the money case — official set times arrive, the crew's ratings
    // ride along untouched, no prompt required.
    if (stored.prefsModifiedAt !== null) {
      await putStoredFestival({
        ...stored,
        festival: { ...festival, crewPrefs: stored.festival.crewPrefs },
        schemaVersion: SCHEMA_VERSION,
        seedFingerprint: fp,
      })
      events.push({
        kind: 'facts-updated-prefs-kept',
        festivalId: festival.id,
        name: festival.name,
      })
      continue
    }

    // Case 2 — fully pristine: fast-forward the whole festival. The common,
    // silent app-update path.
    await putStoredFestival({
      ...stored,
      festival,
      schemaVersion: SCHEMA_VERSION,
      seedFingerprint: fp,
    })
    events.push({ kind: 'fast-forwarded', festivalId: festival.id })
  }

  // Case 6 is the absence of a case: a festival dropped from the registry is
  // simply never visited here, and its stored copy lives on because the picker
  // reads the database, not `bundled`.

  return events
}

/**
 * Apply a pending bundle update the user accepted: take the official facts,
 * keep their ratings, and clear the pending flag. Facts are marked pristine
 * again so future updates flow automatically.
 */
export async function acceptPendingSeed(festivalId: string, bundled: Festival[]): Promise<boolean> {
  const festival = bundled.find((each) => each.id === festivalId)
  const stored = await getStoredFestival(festivalId)
  if (!festival || !stored) return false

  await putStoredFestival({
    ...stored,
    festival: { ...festival, crewPrefs: stored.festival.crewPrefs },
    schemaVersion: SCHEMA_VERSION,
    origin: 'bundled',
    seedFingerprint: fingerprint(festival),
    factsModifiedAt: null,
  })
  await deleteMeta(pendingSeedKey(festivalId))
  return true
}

/**
 * Keep the user's own version. The pending record is retained (marked declined)
 * so the same bundle fingerprint doesn't nag again on the next launch.
 */
export async function declinePendingSeed(festivalId: string): Promise<void> {
  const key = pendingSeedKey(festivalId)
  const existing = await getMeta<PendingSeed>(key)
  if (existing) {
    await setMeta<PendingSeed>(key, { ...existing, declined: true })
  }
}
