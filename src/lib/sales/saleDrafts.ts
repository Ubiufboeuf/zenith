import type { SaleDraft } from '@/types/sales/saleDraftTypes'
import { execute, SALE_STORES } from './saleDatabase'

const STORE_NAME = SALE_STORES.SALE_DRAFTS

export async function saveSaleDraft (draft: SaleDraft): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.put(draft))
}

export function getSaleDraft (draftId: string): Promise<SaleDraft | undefined> {
  return execute(STORE_NAME, 'readonly', (store) => store.get(draftId))
}

export function getSaleDrafts (): Promise<SaleDraft[]> {
  return execute(STORE_NAME, 'readonly', (store) => store.getAll())
}

export async function deleteSaleDraft (draftId: string): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.delete(draftId))
}

export async function updateSaleDraft (draft: SaleDraft): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => {
    const request = store.get(draft.draftId)

    request.onsuccess = () => {
      if (request.result === undefined) return

      store.put(draft)
    }

    return request
  })
}
