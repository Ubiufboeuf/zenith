import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, test } from 'bun:test'
import { saveSaleDraft, getSaleDraft, getSaleDrafts, deleteSaleDraft } from '@/lib/sales/saleDrafts'
import { getPendingSale, getPendingSaleByDraftId } from '@/lib/sales/pendingSales'
import { DEFAULT_CURRENCY, DEFAULT_DISCOUNT_TYPE } from '@/constants/currencyConstants'
import type { SaleDraft } from '@/types/sales/saleDraftTypes'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import type { SalePayload } from '@/types/sales/saleTypes'

function createSaleDraft (): SaleDraft {
  const now = new Date().toISOString()

  return {
    draftId: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    data: {
      listedItems: [],
      payments: [{
        id: crypto.randomUUID(),
        paymentMethod: 'CASH',
        amountPaid: 15000,
        currency: DEFAULT_CURRENCY
      }],
      currency: DEFAULT_CURRENCY,
      generalDiscount: 10,
      generalDiscountType: DEFAULT_DISCOUNT_TYPE
    }
  }
}

beforeEach(async () => {
  for (const draft of await getSaleDrafts()) {
    await deleteSaleDraft(draft.draftId)
  }
})

describe('Persistencia de borradores de ventas', () => {
  test('Permite almacenar y recuperar un borrador', async () => {
    const draft = createSaleDraft()

    await saveSaleDraft(draft)

    expect(await getSaleDraft(draft.draftId)).toEqual(draft)
  })

  test('Permite actualizar un borrador existente', async () => {
    const draft = createSaleDraft()

    await saveSaleDraft(draft)

    const updated: SaleDraft = {
      ...draft,
      data: {
        ...draft.data,
        generalDiscount: 25
      }
    }

    await saveSaleDraft(updated)

    expect(await getSaleDraft(draft.draftId)).toEqual(updated)
    expect(await getSaleDrafts()).toHaveLength(1)
  })

  test('Permite almacenar múltiples borradores simultáneos', async () => {
    const drafts = Array.from(
      { length: 10 },
      () => createSaleDraft()
    )

    await Promise.all(drafts.map(saveSaleDraft))

    expect(await getSaleDrafts()).toHaveLength(10)
  })

  test('Eliminar un borrador no afecta a los demás', async () => {
    const first = createSaleDraft()
    const second = createSaleDraft()

    await saveSaleDraft(first)
    await saveSaleDraft(second)

    await deleteSaleDraft(first.draftId)

    expect(await getSaleDraft(first.draftId)).toBeUndefined()
    expect(await getSaleDrafts()).toEqual([second])
  })

  test('Devuelve undefined para un borrador inexistente', async () => {
    expect(
      await getSaleDraft(crypto.randomUUID())
    ).toBeUndefined()
  })

  test('Permite eliminar un borrador inexistente', async () => {
    const draft = createSaleDraft()

    await saveSaleDraft(draft)
    await deleteSaleDraft(crypto.randomUUID())

    expect(await getSaleDrafts()).toEqual([draft])
  })
})

describe('Migración de la base de datos de ventas', () => {
  test('Conserva las operaciones pendientes al migrar a la versión 2', async () => {
    const previousFactory = globalThis.indexedDB

    globalThis.indexedDB = new IDBFactory()

    try {
      const pending: PendingSale = {
        requestId: crypto.randomUUID(),
        draftId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        payload: {} as SalePayload
      }

      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('zenith', 1)

        request.onupgradeneeded = () => {
          const store = request.result.createObjectStore(
            'pendingSales',
            { keyPath: 'requestId' }
          )

          store.createIndex('draftId', 'draftId', {
            unique: true
          })

          store.add(pending)
        }

        request.onsuccess = () => {
          request.result.close()
          resolve()
        }

        request.onerror = () => reject(request.error)
      })

      const draft = createSaleDraft()

      await saveSaleDraft(draft)

      expect(
        await getPendingSale(pending.requestId)
      ).toEqual(pending)

      expect(
        await getPendingSaleByDraftId(pending.draftId)
      ).toEqual(pending)

      expect(
        await getSaleDraft(draft.draftId)
      ).toEqual(draft)
    } finally {
      globalThis.indexedDB = previousFactory
    }
  })
})
