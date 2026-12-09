import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { initializeSaleDraft, subscribeToSaleDraft } from '@/lib/sales/saleDraftLifecycle'
import { deleteSaleDraft, getSaleDraft } from '@/lib/sales/saleDrafts'
import { addPendingSale } from '@/lib/sales/pendingSales'
import { getSessionDraftId, setSessionDraftId } from '@/lib/sales/saleDraftSession'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { SalePayload } from '@/types/sales/saleTypes'

const data = new Map<string, string>()

const storage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => {
    data.set(key, value)
  },
  removeItem: (key: string) => {
    data.delete(key)
  }
}

const resetStore = () => {
  useNewSaleStore.setState(
    useNewSaleStore.getInitialState(),
    true
  )
}

let previousFactory: IDBFactory

beforeEach(() => {
  previousFactory = globalThis.indexedDB
  globalThis.indexedDB = new IDBFactory()

  data.clear()
  resetStore()
})

afterEach(() => {
  globalThis.indexedDB = previousFactory
  resetStore()
})

async function createDraft () {
  const result = await initializeSaleDraft(storage)

  if (result.status !== 'ready') {
    throw new Error('Se esperaba un borrador editable')
  }

  return result.draft
}

describe('Ciclo de vida de borradores', () => {
  test('Crea y persiste un borrador para la sesión', async () => {
    const draft = await createDraft()

    expect(getSessionDraftId(storage)).toBe(draft.draftId)
    expect(useNewSaleStore.getState().draftId).toBe(draft.draftId)
    expect(await getSaleDraft(draft.draftId)).toEqual(draft)
  })

  test('Reemplaza un identificador inexistente', async () => {
    const previousId = crypto.randomUUID()

    setSessionDraftId(previousId, storage)

    const draft = await createDraft()

    expect(draft.draftId).not.toBe(previousId)
    expect(getSessionDraftId(storage)).toBe(draft.draftId)
  })

  test('Recupera el estado de una venta después de reiniciar el store', async () => {
    const draft = await createDraft()
    const errors: unknown[] = []

    const subscription = subscribeToSaleDraft(
      draft,
      (error) => errors.push(error)
    )

    try {
      useNewSaleStore.setState({
        generalDiscount: 15,
        currency: 'USD',
        payments: [{
          id: crypto.randomUUID(),
          paymentMethod: 'CASH',
          currency: 'EUR',
          amountPaid: 1000
        }]
      })

      await subscription.flush()
    } finally {
      subscription.stop()
    }

    expect(errors).toHaveLength(0)

    resetStore()

    const recovered = await createDraft()
    const state = useNewSaleStore.getState()

    expect(recovered.draftId).toBe(draft.draftId)
    expect(state.generalDiscount).toBe(15)
    expect(state.currency).toBe('USD')
    expect(state.payments[0].currency).toBe('EUR')
    expect(state.payments[0].amountPaid).toBe(1000)
  })

  test('No recupera como editable una operación pendiente', async () => {
    const draft = await createDraft()

    const pending = {
      requestId: crypto.randomUUID(),
      draftId: draft.draftId,
      createdAt: new Date().toISOString(),
      payload: {} as SalePayload
    }

    await addPendingSale(pending)

    resetStore()

    expect(await initializeSaleDraft(storage)).toEqual({
      status: 'pending',
      pending
    })

    expect(useNewSaleStore.getState().draftId).toBeNull()
  })

  test('Conserva el orden de las escrituras', async () => {
    const draft = await createDraft()
    const errors: unknown[] = []

    const subscription = subscribeToSaleDraft(
      draft,
      (error) => errors.push(error)
    )

    try {
      for (let i = 1; i <= 20; i++) {
        useNewSaleStore.getState().setGeneralDiscount(i)
      }

      await subscription.flush()

      const saved = await getSaleDraft(draft.draftId)

      expect(saved?.data.generalDiscount).toBe(20)
      expect(saved?.createdAt).toBe(draft.createdAt)
      expect(errors).toHaveLength(0)
    } finally {
      subscription.stop()
    }
  })

  test('Deja de persistir cambios al cancelar la suscripción', async () => {
    const draft = await createDraft()
    const errors: unknown[] = []

    const subscription = subscribeToSaleDraft(
      draft,
      (error) => errors.push(error)
    )

    subscription.stop()

    useNewSaleStore.getState().setGeneralDiscount(50)

    await subscription.flush()

    expect(await getSaleDraft(draft.draftId)).toEqual(draft)
    expect(errors).toHaveLength(0)
  })

  test('La persistencia automática no recrea borradores eliminados', async () => {
    const draft = await createDraft()
    const errors: unknown[] = []

    const subscription = subscribeToSaleDraft(
      draft,
      (error) => errors.push(error)
    )

    try {
      await deleteSaleDraft(draft.draftId)

      useNewSaleStore.getState().setGeneralDiscount(25)

      await subscription.flush()

      expect(await getSaleDraft(draft.draftId)).toBeUndefined()
      expect(errors).toHaveLength(0)
    } finally {
      subscription.stop()
    }
  })
})
