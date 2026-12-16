const DATABASE_NAME = 'zenith'
const DATABASE_VERSION = 4

export const STORES = {
  PENDING_SALES: 'pendingSales',
  SALE_DRAFTS: 'saleDrafts',
  PENDING_PRODUCTS: 'pendingProducts',
  PRODUCT_DRAFTS: 'productDrafts'
} as const

type StoreName = typeof STORES[keyof typeof STORES]

export function openDatabase (): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    )

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORES.PENDING_SALES)) {
        const store = db.createObjectStore(
          STORES.PENDING_SALES,
          { keyPath: 'requestId' }
        )

        store.createIndex('draftId', 'draftId', {
          unique: true
        })
      }

      if (!db.objectStoreNames.contains(STORES.SALE_DRAFTS)) {
        db.createObjectStore(
          STORES.SALE_DRAFTS,
          { keyPath: 'draftId' }
        )
      }

      if (!db.objectStoreNames.contains(STORES.PENDING_PRODUCTS)) {
        db.createObjectStore(STORES.PENDING_PRODUCTS, {
          keyPath: 'id'
        })
      }

      if (!db.objectStoreNames.contains(STORES.PRODUCT_DRAFTS)) {
        db.createObjectStore(STORES.PRODUCT_DRAFTS, {
          keyPath: 'id'
        })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function execute<T> (storeName: StoreName, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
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
