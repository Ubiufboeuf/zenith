import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import { execute, openDatabase, SALE_STORES } from './saleDatabase'
import { publishSaleDraftEvent } from './saleDraftChannel'

const STORE_NAME = SALE_STORES.PENDING_SALES

export async function addPendingSale (sale: PendingSale): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.add(sale))
  publishSaleDraftEvent({ type: 'operation-changed', draftId: sale.draftId })
}

export function getPendingSale (requestId: string): Promise<PendingSale | undefined> {
  return execute(STORE_NAME, 'readonly', (store) => store.get(requestId))
}

export function getPendingSales (): Promise<PendingSale[]> {
  return execute(STORE_NAME, 'readonly', (store) => store.getAll())
}

export function getPendingSaleByDraftId (draftId: string): Promise<PendingSale | undefined> {
  return execute(STORE_NAME, 'readonly', (store) => {
    return store.index('draftId').get(draftId)
  })
}

export async function deletePendingSale (requestId: string): Promise<void> {
  const previous: PendingSale | undefined = await execute(STORE_NAME, 'readwrite', (store) => {
    const request = store.get(requestId)
    request.onsuccess = () => { store.delete(requestId) }
    return request
  })

  if (previous) {
    publishSaleDraftEvent({ type: 'operation-changed', draftId: previous.draftId })
  }
}

export async function completePendingSale (sale: PendingSale): Promise<void> {
  const db = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([
        SALE_STORES.PENDING_SALES,
        SALE_STORES.SALE_DRAFTS
      ], 'readwrite')

      transaction.oncomplete = () => resolve()

      transaction.onabort = () => {
        reject(transaction.error ?? new Error(
          'No se pudo finalizar la operación local'
        ))
      }

      transaction
        .objectStore(SALE_STORES.PENDING_SALES)
        .delete(sale.requestId)

      transaction
        .objectStore(SALE_STORES.SALE_DRAFTS)
        .delete(sale.draftId)
    })
  } finally {
    db.close()
  }
}
