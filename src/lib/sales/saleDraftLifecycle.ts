import { useNewSaleStore } from '@/stores/newSaleStore'
import type { SaleDraft } from '@/types/sales/saleDraftTypes'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import { getSaleDraft, saveSaleDraft, updateSaleDraft } from './saleDrafts'
import { getPendingSaleByDraftId } from './pendingSales'
import { getSessionDraftId, setSessionDraftId } from './saleDraftSession'
import { getSaleDraftData, hasSaleDraftChanged } from './saleDraftData'

type InitializationResult =
  { status: 'ready', draft: SaleDraft } |
  { status: 'pending', pending: PendingSale }

export async function initializeSaleDraft (storage?: Parameters<typeof getSessionDraftId>[0]): Promise<InitializationResult> {
  const sessionDraftId = getSessionDraftId(storage)

  if (sessionDraftId) {
    const pending = await getPendingSaleByDraftId(sessionDraftId)

    if (pending) {
      return {
        status: 'pending',
        pending
      }
    }

    const draft = await getSaleDraft(sessionDraftId)

    if (draft) {
      useNewSaleStore.setState({ ...draft.data, draftId: draft.draftId })

      return {
        status: 'ready',
        draft
      }
    }
  }

  const draftId = crypto.randomUUID()
  const now = new Date().toISOString()

  const draft: SaleDraft = {
    draftId,
    createdAt: now,
    updatedAt: now,
    data: structuredClone(getSaleDraftData())
  }

  await saveSaleDraft(draft)

  setSessionDraftId(draftId, storage)

  useNewSaleStore.getState().setDraftId(draftId)

  return {
    status: 'ready',
    draft
  }
}

export function subscribeToSaleDraft (draft: SaleDraft, onError: (error: unknown) => void) {
  let queue = Promise.resolve()

  const unsubscribe = useNewSaleStore.subscribe(
    (state, previous) => {
      if (state.draftId !== draft.draftId) return
      if (!hasSaleDraftChanged(state, previous)) return

      const updated: SaleDraft = {
        draftId: draft.draftId,
        createdAt: draft.createdAt,
        updatedAt: new Date().toISOString(),
        data: structuredClone(getSaleDraftData(state))
      }

      queue = queue.then(async () => {
        try {
          await updateSaleDraft(updated)
        } catch (error) {
          onError(error)
        }
      })
    }
  )

  return {
    stop: unsubscribe,
    flush: () => queue
  }
}
