import type { PendingProduct } from '@/types/products/pendingProductTypes'
import { execute, STORES, openDatabase } from '@/lib/database'

const STORE_NAME = STORES.PENDING_PRODUCTS

export async function addPendingProduct (product: PendingProduct): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.add(product))
}

export function getPendingProduct (id: string): Promise<PendingProduct | undefined> {
  return execute(STORE_NAME, 'readonly', (store) => store.get(id))
}

export function getPendingProducts (): Promise<PendingProduct[]> {
  return execute(STORE_NAME, 'readonly', (store) => store.getAll())
}

export async function deletePendingProduct (id: string): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.delete(id))
}

export async function completePendingProduct (id: string): Promise<void> {
  const db = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([
        STORES.PENDING_PRODUCTS,
        STORES.PRODUCT_DRAFTS
      ], 'readwrite')

      transaction.oncomplete = () => resolve()

      transaction.onabort = () => {
        reject(transaction.error ?? new Error(
          'No se pudo finalizar la operación local'
        ))
      }

      transaction.objectStore(STORES.PENDING_PRODUCTS).delete(id)
      transaction.objectStore(STORES.PRODUCT_DRAFTS).delete(id)
    })
  } finally {
    db.close()
  }
}
