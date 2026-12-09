import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import { execute, SALE_STORES } from './saleDatabase'

const STORE_NAME = SALE_STORES.PENDING_SALES

export async function addPendingSale (sale: PendingSale): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.add(sale))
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
  await execute(STORE_NAME, 'readwrite', (store) => store.delete(requestId))
}
