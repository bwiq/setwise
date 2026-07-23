/**
 * The storage layer's public surface. Everything above `src/storage/` imports
 * from here, never from the individual modules, so the IndexedDB details stay
 * behind one door.
 */

export { loadFestivals, getStoredFestival, putStoredFestival, deleteStoredFestival } from './festivals'
export { runSeed, acceptPendingSeed, declinePendingSeed } from './seed'
export { getMeta, setMeta, deleteMeta, pendingSeedKey } from './meta'
export { fingerprint } from './fingerprint'
export type {
  StoredFestival,
  FestivalOrigin,
  LastSelection,
  PendingSeed,
  SeedEvent,
} from './types'
export { SCHEMA_VERSION } from './types'
