/**
 * Exercises the seed/reconcile algorithm across all six branches against a real
 * (in-memory) IndexedDB. Run with `npm run test:seed`.
 *
 * The seed logic is the riskiest new code — it decides when to overwrite a
 * user's festival — and its dirty-flag branches can't be reached from the UI
 * until the editor lands, so they'd otherwise ship untested. This drives them
 * directly.
 */

import 'fake-indexeddb/auto'

import type { Festival } from '../src/lib/types'
import {
  getStoredFestival,
  putStoredFestival,
  loadFestivals,
  runSeed,
  acceptPendingSeed,
  getMeta,
  pendingSeedKey,
} from '../src/storage'
import { fingerprint } from '../src/storage/fingerprint'
import type { PendingSeed } from '../src/storage/types'

let failures = 0
function check(label: string, ok: boolean): void {
  console.log(`  ${ok ? '✓' : '✗ FAIL'}  ${label}`)
  if (!ok) failures += 1
}

/** A minimal festival; `v` lets a test produce a changed "later" bundle version. */
function makeFestival(id: string, v: number, crewPrefs: Festival['crewPrefs'] = {}): Festival {
  return {
    id,
    name: `Fest ${id}`,
    year: 2026,
    location: 'Somewhere',
    dateRange: 'A weekend',
    blurb: 'A test festival',
    emoji: '🎪',
    dataStatus: v === 1 ? 'lineup-only' : 'confirmed',
    dataNote: `version ${v}`,
    stages: ['Main'],
    walkTimes: {},
    crewPrefs,
    days: [
      {
        id: 'fri',
        label: 'Friday',
        date: '2026-09-18',
        // v1 has no times (lineup-only); v2 ships the real schedule.
        lineup: v === 1 ? [] : [{ artist: 'Headliner', stage: 'Main', start: '21:00', end: '22:00' }],
        roster: v === 1 ? ['Headliner'] : undefined,
      },
    ],
  }
}

async function main() {
  // Case 1 — first run seeds a fresh festival.
  console.log('Case 1 — seed on first run')
  const v1 = makeFestival('edc', 1)
  let events = await runSeed([v1])
  let stored = await getStoredFestival('edc')
  check('one seeded event', events.length === 1 && events[0].kind === 'seeded')
  check('stored with bundled origin', stored?.origin === 'bundled')
  check('fingerprint recorded', stored?.seedFingerprint === fingerprint(v1))
  check('both edit stamps null', stored?.factsModifiedAt === null && stored?.prefsModifiedAt === null)

  // Re-run with the same bundle — must be a silent no-op.
  console.log('Idempotence — re-seeding unchanged bundle')
  events = await runSeed([v1])
  check('no events on unchanged re-seed', events.length === 0)

  // Case 2 — pristine copy fast-forwards when the bundle changes.
  console.log('Case 2 — fast-forward a pristine festival')
  const v2 = makeFestival('edc', 2)
  events = await runSeed([v2])
  stored = await getStoredFestival('edc')
  check('fast-forwarded event', events.some((e) => e.kind === 'fast-forwarded'))
  check('now confirmed', stored?.festival.dataStatus === 'confirmed')
  check('day has real set times', (stored?.festival.days[0].lineup.length ?? 0) === 1)

  // Case 3 — ratings edited, facts pristine → take facts, keep ratings.
  console.log('Case 3 — ratings kept while facts update')
  // Seed v1 fresh under a new id, then mark prefs dirty as the editor would.
  const p1 = makeFestival('shaky', 1)
  await runSeed([p1])
  let s = (await getStoredFestival('shaky'))!
  await putStoredFestival({
    ...s,
    festival: { ...s.festival, crewPrefs: { Liam: { Headliner: 5 } } },
    prefsModifiedAt: Date.now(),
  })
  const p2 = makeFestival('shaky', 2)
  events = await runSeed([p2])
  stored = await getStoredFestival('shaky')
  check('facts-updated-prefs-kept event', events.some((e) => e.kind === 'facts-updated-prefs-kept'))
  check('official times taken', (stored?.festival.days[0].lineup.length ?? 0) === 1)
  check('ratings preserved', stored?.festival.crewPrefs.Liam?.Headliner === 5)
  check('fingerprint advanced to v2', stored?.seedFingerprint === fingerprint(p2))

  // Case 4 — facts edited → never auto-overwrite; a pending update is recorded.
  console.log('Case 4 — facts edited blocks auto-update')
  const f1 = makeFestival('bonn', 1)
  await runSeed([f1])
  s = (await getStoredFestival('bonn'))!
  await putStoredFestival({
    ...s,
    festival: { ...s.festival, dataNote: 'hand-edited by user' },
    factsModifiedAt: Date.now(),
  })
  const f2 = makeFestival('bonn', 2)
  events = await runSeed([f2])
  stored = await getStoredFestival('bonn')
  let pending = await getMeta<PendingSeed>(pendingSeedKey('bonn'))
  check('update-pending event', events.some((e) => e.kind === 'update-pending'))
  check('festival NOT overwritten', stored?.festival.dataNote === 'hand-edited by user')
  check('pending record written', pending?.fingerprint === fingerprint(f2))

  // Pending must not re-nag on the next launch with the same bundle.
  events = await runSeed([f2])
  check('no repeat pending event', !events.some((e) => e.kind === 'update-pending'))

  // Accepting the pending update takes facts, keeps prefs, clears the flag.
  console.log('acceptPendingSeed — apply the held update')
  await acceptPendingSeed('bonn', [f2])
  stored = await getStoredFestival('bonn')
  pending = await getMeta<PendingSeed>(pendingSeedKey('bonn'))
  check('facts now updated', stored?.festival.dataNote === 'version 2')
  check('facts stamp cleared', stored?.factsModifiedAt === null)
  check('pending record cleared', pending === undefined)

  // Case 5 — an imported copy sharing a bundled id is protected like case 4.
  console.log('Case 5 — imported copy is never clobbered')
  const imported = makeFestival('sonic', 9)
  await putStoredFestival({
    id: 'sonic',
    schemaVersion: 1,
    festival: imported,
    origin: 'imported',
    seedFingerprint: null,
    factsModifiedAt: null,
    prefsModifiedAt: null,
    createdAt: Date.now(),
  })
  events = await runSeed([makeFestival('sonic', 2)])
  stored = await getStoredFestival('sonic')
  check('imported copy kept', stored?.festival.dataNote === 'version 9')
  check('pending recorded for import', events.some((e) => e.kind === 'update-pending'))

  // Case 6 — a festival dropped from the registry survives on device.
  console.log('Case 6 — dropped-from-registry festival persists')
  await runSeed([]) // registry no longer contains anything
  const all = await loadFestivals()
  check('previously stored festivals remain', all.some((f) => f.id === 'edc'))

  console.log(`\n${failures === 0 ? 'ALL SEED CASES PASS' : `${failures} CHECK(S) FAILED`}`)
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
