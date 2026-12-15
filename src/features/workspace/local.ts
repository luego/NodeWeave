import { readWorkspace } from '../persistence/document'
import type { Workspace } from './programs'

export class InvalidWorkspace extends Error {}
export class WorkspaceConflict extends Error {}

export type SaveWorkspace = (state: Workspace) => Promise<void>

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
    const { snapshot, revision } = await new Promise<{ snapshot: unknown; revision: unknown }>((resolve, reject) => {
      const transaction = db.transaction('workspace')
      transaction.onabort = () => reject(transaction.error)
      const store = transaction.objectStore('workspace')
      const current = store.get('current')
      const version = store.get('revision')
      transaction.oncomplete = () => resolve({ snapshot: current.result, revision: version.result })
    })
    try {
      const saved = snapshot === undefined ? undefined : readWorkspace(snapshot)
      return { save: workspaceWriter(db, revision), saved }
    } catch (error) {
      throw new InvalidWorkspace(error instanceof Error ? error.message : 'Invalid workspace data.')
    }
  } catch (error) {
    db.close()
    throw error
  }
}

// Check and update the revision in one exclusive transaction. Older workspaces
// have no revision until their first save. Failed writes leave the token intact.
function workspaceWriter(db: IDBDatabase, expected: unknown): SaveWorkspace {
  return state => new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('workspace', 'readwrite')
    const store = transaction.objectStore('workspace')
    const revision = store.get('revision')
    const next = crypto.randomUUID()
    transaction.onabort = () => reject(transaction.error)
    transaction.oncomplete = () => {
      expected = next
      resolve()
    }
    revision.onsuccess = () => {
      if (revision.result !== expected) {
        reject(new WorkspaceConflict())
        transaction.abort()
        return
      }
      try {
        store.put(state, 'current')
        store.put(next, 'revision')
      } catch (error) {
        reject(error)
        transaction.abort()
      }
    }
  })
}
