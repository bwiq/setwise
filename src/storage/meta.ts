/**
 * The `meta` key-value store: small app state that isn't a festival.
 *
 * Holds the last-opened selection, the eventual `whoAmI` (which crew member
 * this device belongs to — a prerequisite for scoping local notifications),
 * and per-festival `pendingSeed` records. Everything here is tiny and keyed by
 * a string; the festivals themselves live in their own store.
 */

import { META_STORE, deleteRecord, getRecord, putRecord } from './db'

interface MetaRecord<T> {
  key: string
  value: T
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const record = await getRecord<MetaRecord<T>>(META_STORE, key)
  return record?.value
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  await putRecord<MetaRecord<T>>(META_STORE, { key, value })
}

export async function deleteMeta(key: string): Promise<void> {
  await deleteRecord(META_STORE, key)
}

/** Namespaced key for the pending-update record of one festival. */
export function pendingSeedKey(festivalId: string): string {
  return `pendingSeed:${festivalId}`
}
