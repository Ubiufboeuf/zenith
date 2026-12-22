import { useSettings } from '@/stores/settingsStore'
import { v4 } from 'uuid'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { SaleDraft } from '@/types/sales/saleDraftTypes'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import { getSaleDraft, createSaleDraft, updateSaleDraft } from './saleDrafts'
import { getPendingSaleByDraftId } from './pendingSales'
import { getSessionDraftId, setSessionDraftId } from './saleDraftSession'
import { getSaleDraftData, hasSaleDraftChanged } from './saleDraftData'

type InitializationResult =
  { status: 'ready', draft: SaleDraft, persisted: boolean } |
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
        draft,
        persisted: true
      }
    }
  }

  const { currency, payment, documentType } = useSettings.getState()
  useNewSaleStore.setState({
    currency,
    documentType,
    payments: [{ id: 'initial', paymentMethod: payment, amountPaid: 0, currency }]
  })

  const draftId = v4()
  const now = new Date().toISOString()

  const draft: SaleDraft = {
    draftId,
    createdAt: now,
    updatedAt: now,
    data: structuredClone(getSaleDraftData())
  }

  setSessionDraftId(draftId, storage)

  useNewSaleStore.getState().setDraftId(draftId)

  return {
    status: 'ready',
    draft,
    persisted: false
  }
}

export function subscribeToSaleDraft (draft: SaleDraft, onError: (error: unknown) => void, initiallyPersisted: boolean) {
  let queue = Promise.resolve()
  let persisted = initiallyPersisted
  let failed = false
  let lastError: unknown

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
          if (!persisted) {
            if (updated.data.listedItems.length === 0) return

            await createSaleDraft(updated)
            persisted = true
          } else {
            await updateSaleDraft(updated)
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
  )

  return {
    stop: unsubscribe,
    async flush (allowFailure = false) {
      await queue
      if (failed && !allowFailure) throw lastError
    }
  }
}
