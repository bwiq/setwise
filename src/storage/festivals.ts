/**
 * CRUD for stored festivals, plus the read the app actually renders from.
 *
 * `loadFestivals` is the single source of truth for the picker once seeding has
 * run: the UI reads the database, never the bundled registry directly. That's
 * the invariant that lets a festival deleted from the registry survive on
 * device, and lets an edited copy diverge from its seed.
 */

import type { Festival } from '../lib/types'

import { FESTIVAL_STORE, deleteRecord, getAllRecords, getRecord, putRecord } from './db'
import type { StoredFestival } from './types'

export function getStoredFestival(id: string): Promise<StoredFestival | undefined> {
  return getRecord<StoredFestival>(FESTIVAL_STORE, id)
}

export function getAllStoredFestivals(): Promise<StoredFestival[]> {
  return getAllRecords<StoredFestival>(FESTIVAL_STORE)
}

export function putStoredFestival(record: StoredFestival): Promise<void> {
  return putRecord(FESTIVAL_STORE, record)
}

export function deleteStoredFestival(id: string): Promise<void> {
  return deleteRecord(FESTIVAL_STORE, id)
}

/**
 * The plain `Festival` list for the UI, in the registry's original order where
 * that's known (bundled festivals carry a `createdAt` from seed time; ties and
 * user-authored festivals fall back to name). The storage envelope is unwrapped
 * here so nothing above this layer has to know about seed bookkeeping.
 */
export async function loadFestivals(): Promise<Festival[]> {
  const stored = await getAllStoredFestivals()
  return stored
    .sort((a, b) => a.createdAt - b.createdAt || a.festival.name.localeCompare(b.festival.name))
    .map((record) => record.festival)
}
