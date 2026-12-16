import type { SavedProductDraft } from '@/types/products/productDraftTypes'
import { execute, STORES } from '@/lib/database'

const STORE_NAME = STORES.PRODUCT_DRAFTS

export async function createProductDraft (draft: SavedProductDraft): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.add(draft))
}

export function getProductDraft (id: string): Promise<SavedProductDraft | undefined> {
  return execute(STORE_NAME, 'readonly', (store) => store.get(id))
}

export function getProductDrafts (): Promise<SavedProductDraft[]> {
  return execute(STORE_NAME, 'readonly', (store) => store.getAll())
}

export async function updateProductDraft (draft: SavedProductDraft): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => {
    const request = store.get(draft.id)

    request.onsuccess = () => {
      if (request.result === undefined) return

      store.put(draft)
    }

    return request
  })
}

export async function deleteProductDraft (id: string): Promise<void> {
  await execute(STORE_NAME, 'readwrite', (store) => store.delete(id))
}
