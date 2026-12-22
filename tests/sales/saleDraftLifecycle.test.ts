import { defaults, useSettings, validateSettings } from '@/stores/settingsStore'
import { v4 } from 'uuid'
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { initializeSaleDraft, subscribeToSaleDraft } from '@/lib/sales/saleDraftLifecycle'
import { deleteSaleDraft, getSaleDraft, getSaleDrafts } from '@/lib/sales/saleDrafts'
import { addPendingSale } from '@/lib/sales/pendingSales'
import { getSessionDraftId, setSessionDraftId } from '@/lib/sales/saleDraftSession'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { subscribeToSaleDraftEvents, type SaleDraftEvent } from '@/lib/sales/saleDraftChannel'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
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

async function initializeDraft () {
  const result = await initializeSaleDraft(storage)

  if (result.status !== 'ready') {
    throw new Error('Se esperaba un borrador editable')
  }

  return result
}

function addProduct () {
  const productId = v4()

  useNewSaleStore.getState().setListedItems([{
    id: v4(),
    productId,
    quantity: 1,
    unitPriceAtMoment: 10000,
    discount: 0,
    discountType: '%',
    ivaRate: 22,
    enabled: true,
    product: {
      id: productId,
      title: 'Producto de prueba',
      subtitle: '',
      provider: '',
      brand: '',
      category: '',
      costPrice: 5000,
      costCurrency: DEFAULT_CURRENCY,
      salePrice: 10000,
      saleCurrency: DEFAULT_CURRENCY,
      stock: 10,
      codes: []
    }
  }])
}

async function createDraft () {
  const { draft, persisted } = await initializeDraft()
  const errors: unknown[] = []
  const subscription = subscribeToSaleDraft(draft, (error) => errors.push(error), persisted)

  try {
    addProduct()
    await subscription.flush()
  } finally {
    subscription.stop()
  }

  expect(errors).toHaveLength(0)
  const saved = await getSaleDraft(draft.draftId)
  if (!saved) throw new Error('No se persistió el borrador')
  return saved
}

describe('Ciclo de vida de borradores', () => {
  test('Abrir o recargar una venta vacía no crea borradores', async () => {
    const { draft, persisted } = await initializeDraft()
    expect(persisted).toBe(false)
    const subscription = subscribeToSaleDraft(draft, () => {}, persisted)

    try {
      useNewSaleStore.getState().setCurrency('USD')
      await subscription.flush()
      expect(await getSaleDrafts()).toHaveLength(0)
    } finally {
      subscription.stop()
    }

    resetStore()
    await initializeDraft()
    expect(await getSaleDrafts()).toHaveLength(0)
  })

  test('Notifica la creación, actualización y eliminación sin recrear el borrador', async () => {
    const { draft, persisted } = await initializeDraft()
    const events: SaleDraftEvent[] = []
    const errors: unknown[] = []
    const unsubscribe = subscribeToSaleDraftEvents((event) => events.push(event))
    const subscription = subscribeToSaleDraft(draft, (error) => errors.push(error), persisted)

    try {
      addProduct()
      useNewSaleStore.getState().setGeneralDiscount(10)
      await subscription.flush()
      expect(await getSaleDraft(draft.draftId)).toBeDefined()
      await deleteSaleDraft(draft.draftId)
      useNewSaleStore.getState().setGeneralDiscount(20)
      await subscription.flush()
      expect(await getSaleDraft(draft.draftId)).toBeUndefined()
      expect(events).toEqual([
        { type: 'created', draftId: draft.draftId },
        { type: 'updated', draftId: draft.draftId },
        { type: 'deleted', draftId: draft.draftId }
      ])
      expect(errors).toHaveLength(0)
    } finally {
      subscription.stop()
      unsubscribe()
    }
  })

  test('Persiste un borrador para la sesión al agregar un producto', async () => {
    const draft = await createDraft()

    expect(getSessionDraftId(storage)).toBe(draft.draftId)
    expect(useNewSaleStore.getState().draftId).toBe(draft.draftId)
    expect(await getSaleDraft(draft.draftId)).toEqual(draft)
  })

  test('Reemplaza un identificador inexistente', async () => {
    const previousId = v4()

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
      (error) => errors.push(error),
      true
    )

    try {
      useNewSaleStore.setState({
        generalDiscount: 15,
        currency: 'USD',
        payments: [{
          id: v4(),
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

    const { draft: recovered, persisted } = await initializeDraft()
    expect(persisted).toBe(true)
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
      requestId: v4(),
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
      (error) => errors.push(error),
      true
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
      (error) => errors.push(error),
      true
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
      (error) => errors.push(error),
      true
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

test('Las preferencias de venta se aplican solo al iniciar un borrador nuevo', async () => {
  try {
    useSettings.setState({ currency: 'EUR', documentType: 'INVOICE', payment: 'BANK_TRANSFER' })
    const saved = await createDraft()
    expect(saved.data.currency).toBe('EUR')
    expect(saved.data.documentType).toBe('INVOICE')
    expect(saved.data.payments[0]).toMatchObject({ currency: 'EUR', paymentMethod: 'BANK_TRANSFER' })
    useSettings.setState(defaults)
    resetStore()
    const restored = await initializeDraft()
    expect(restored.draft.data).toEqual(saved.data)
    expect(useNewSaleStore.getState().currency).toBe('EUR')
  } finally {
    useSettings.setState(defaults)
  }
})

test('Los ajustes inválidos se descartan de forma independiente', () => {
  expect(validateSettings(null)).toEqual(defaults)
  expect(validateSettings({ pageSize: 25, currency: 'BRL', camera: 'lens', front: 'true', payment: null }))
    .toEqual({ ...defaults, camera: 'lens' })
})
