import { isEmptyDraft, type ProductDraft } from './productDraft'
import { createProductDraft, updateProductDraft } from './productDrafts'
import type { SavedProductDraft } from '@/types/products/productDraftTypes'

export function createDraftPersistence (draft: SavedProductDraft, initiallyPersisted: boolean, onError: (error: unknown) => void) {
  let queue = Promise.resolve()
  let persisted = initiallyPersisted
  let failed = false
  let lastError: unknown

  function save (data: ProductDraft) {
    if (data.id !== draft.id) return

    const updated: SavedProductDraft = {
      id: draft.id,
      createdAt: draft.createdAt,
      updatedAt: new Date().toISOString(),
      data: structuredClone(data)
    }

    queue = queue.then(async () => {
      try {
        if (!persisted) {
          if (isEmptyDraft(updated.data)) return

          await createProductDraft(updated)
          persisted = true
        } else {
          await updateProductDraft(updated)
        }

        failed = false
        lastError = undefined
      } catch (error) {
        failed = true
        lastError = error
        onError(error)
      }
    })
  }

  async function flush (allowFailure = false) {
    await queue

    if (failed && !allowFailure) throw lastError
  }

  return { save, flush }
}
