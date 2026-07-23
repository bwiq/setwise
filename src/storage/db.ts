/**
 * The IndexedDB handle and a small promise-based access layer.
 *
 * IndexedDB is chosen over localStorage deliberately: it's asynchronous (so a
 * whole-festival write never blocks a rating slider), it stores structured
 * objects without JSON round-tripping, and — inside a Capacitor container — it
 * is not subject to the ~7-day eviction Safari applies to unused PWA storage.
 * That durability is the whole reason this app becomes native rather than a
 * bookmarked page.
 *
 * Every write resolves on the transaction's `complete` event, not merely the
 * request's `success`, so a resolved promise means the data is durably on disk
 * — the guarantee a festival plan that has to survive a weekend depends on.
 */

const DB_NAME = 'setwise'
/** Governs object stores/indexes only. The persisted `Festival` shape is versioned separately (`SCHEMA_VERSION`). */
const DB_VERSION = 1

export const FESTIVAL_STORE = 'festivals'
export const META_STORE = 'meta'

let dbPromise: Promise<IDBDatabase> | null = null

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(FESTIVAL_STORE)) {
        db.createObjectStore(FESTIVAL_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => {
      const db = request.result
      // If another tab triggers an upgrade, this connection must step aside or
      // it blocks the upgrade forever. Drop the cache so the next call reopens.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }

    request.onerror = () => reject(request.error)
  })

  return dbPromise
}

/** Read one record by key. Resolves `undefined` if absent. */
export async function getRecord<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(store, 'readonly').objectStore(store).get(key)
    request.onsuccess = () => resolve(request.result as T | undefined)
    request.onerror = () => reject(request.error)
  })
}

/** Read every record in a store. */
export async function getAllRecords<T>(store: string): Promise<T[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(store, 'readonly').objectStore(store).getAll()
    request.onsuccess = () => resolve(request.result as T[])
    request.onerror = () => reject(request.error)
  })
}

/** Write one record, resolving only once the transaction has committed. */
export async function putRecord<T>(store: string, value: T): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    tx.objectStore(store).put(value)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/** Delete one record by key, resolving once the transaction has committed. */
export async function deleteRecord(store: string, key: IDBValidKey): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    tx.objectStore(store).delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}
