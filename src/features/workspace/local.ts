import { readWorkspace } from '../persistence/document'
import type { Workspace } from './programs'

export class InvalidWorkspace extends Error {}

export async function loadWorkspace() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('nodeweave', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('workspace')
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      request.onsuccess = () => request.result.close()
      reject(new Error('Workspace unavailable'))
    }
    request.onsuccess = () => resolve(request.result)
  })
  db.onversionchange = () => db.close()
  try {
    const saved = await new Promise<unknown>((resolve, reject) => {
      const read = db.transaction('workspace').objectStore('workspace').get('current')
      read.onerror = () => reject(read.error)
      read.onsuccess = () => resolve(read.result)
    })
    try {
      return { db, saved: saved === undefined ? undefined : readWorkspace(saved) }
    } catch (error) {
      throw new InvalidWorkspace(error instanceof Error ? error.message : 'Invalid workspace data.')
    }
  } catch (error) {
    db.close()
    throw error
  }
}

// Transactions on this store commit in creation order. Tabs and documents change atomically.
export function saveWorkspace(db: IDBDatabase, state: Workspace): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('workspace', 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    transaction.objectStore('workspace').put(state, 'current')
  })
}
