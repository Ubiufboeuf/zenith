const DATABASE_NAME = 'zenith'
const DATABASE_VERSION = 2

export const SALE_STORES = {
  PENDING_SALES: 'pendingSales',
  SALE_DRAFTS: 'saleDrafts'
} as const

type SaleStoreName = typeof SALE_STORES[keyof typeof SALE_STORES]

export function openDatabase (): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    )

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(SALE_STORES.PENDING_SALES)) {
        const store = db.createObjectStore(
          SALE_STORES.PENDING_SALES,
          { keyPath: 'requestId' }
        )

        store.createIndex('draftId', 'draftId', {
          unique: true
        })
      }

      if (!db.objectStoreNames.contains(SALE_STORES.SALE_DRAFTS)) {
        db.createObjectStore(
          SALE_STORES.SALE_DRAFTS,
          { keyPath: 'draftId' }
        )
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function execute<T> (storeName: SaleStoreName, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase()

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(storeName, mode)
      const store = transaction.objectStore(storeName)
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
