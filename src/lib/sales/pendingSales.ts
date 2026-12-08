import type { PendingSale } from '@/types/sales/pendingSaleTypes'

const DATABASE_NAME = 'zenith'
const DATABASE_VERSION = 1
const STORE_NAME = 'pendingSales'

function openDatabase (): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'requestId'
        })

        store.createIndex('draftId', 'draftId', {
          unique: true
        })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function execute<T> (mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase()

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode)
      const store = transaction.objectStore(STORE_NAME)
      const request = operation(store)

      transaction.oncomplete = () => {
        resolve(request.result)
      }

      transaction.onabort = () => {
        reject(transaction.error ?? new Error(
          'La transacción local fue cancelada'
        ))
      }
    })
  } finally {
    db.close()
  }
}

export async function addPendingSale (sale: PendingSale): Promise<void> {
  await execute('readwrite', (store) => store.add(sale))
}

export function getPendingSale (requestId: string): Promise<PendingSale | undefined> {
  return execute('readonly', (store) => store.get(requestId))
}

export function getPendingSales (): Promise<PendingSale[]> {
  return execute('readonly', (store) => store.getAll())
}

export function getPendingSaleByDraftId (draftId: string): Promise<PendingSale | undefined> {
  return execute('readonly', (store) => {
    return store.index('draftId').get(draftId)
  })
}

export async function deletePendingSale (requestId: string): Promise<void> {
  await execute('readwrite', (store) => store.delete(requestId))
}
