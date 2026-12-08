import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, test } from 'bun:test'
import {
  addPendingSale,
  deletePendingSale,
  getPendingSale,
  getPendingSales,
  getPendingSaleByDraftId
} from '@/lib/sales/pendingSales'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import type { SalePayload } from '@/types/sales/saleTypes'

function createPendingSale (
  draftId: string = crypto.randomUUID(),
  requestId: string = crypto.randomUUID()
): PendingSale {
  return {
    requestId,
    draftId,
    createdAt: new Date().toISOString(),
    payload: {} as SalePayload
  }
}

beforeEach(async () => {
  const sales = await getPendingSales()

  for (const sale of sales) {
    await deletePendingSale(sale.requestId)
  }
})

describe('Persistencia de ventas pendientes', () => {
  test('Permite almacenar y recuperar una operación', async () => {
    const sale = createPendingSale()

    await addPendingSale(sale)

    expect(await getPendingSale(sale.requestId)).toEqual(sale)
  })

  test('Permite almacenar múltiples operaciones simultáneas', async () => {
    const sales = Array.from(
      { length: 10 },
      () => createPendingSale()
    )

    await Promise.all(sales.map(addPendingSale))

    expect(await getPendingSales()).toHaveLength(10)
  })

  test('Permite recuperar una operación por su borrador', async () => {
    const sale = createPendingSale()

    await addPendingSale(sale)

    expect(await getPendingSaleByDraftId(sale.draftId)).toEqual(sale)
  })

  test('Rechaza identificadores de operación duplicados', async () => {
    const sale = createPendingSale()

    await addPendingSale(sale)

    await expect(addPendingSale(sale)).rejects.toThrow()

    expect(await getPendingSales()).toHaveLength(1)
  })

  test('Rechaza múltiples operaciones para el mismo borrador', async () => {
    const first = createPendingSale()
    const second = createPendingSale(first.draftId)

    await addPendingSale(first)

    await expect(addPendingSale(second)).rejects.toThrow()

    expect(await getPendingSales()).toEqual([first])
  })

  test('Impide registrar simultáneamente el mismo borrador', async () => {
    const draftId = crypto.randomUUID()

    const results = await Promise.allSettled([
      addPendingSale(createPendingSale(draftId)),
      addPendingSale(createPendingSale(draftId))
    ])

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1)
    expect(await getPendingSales()).toHaveLength(1)
  })

  test('Eliminar una operación no afecta a las demás', async () => {
    const first = createPendingSale()
    const second = createPendingSale()

    await addPendingSale(first)
    await addPendingSale(second)

    await deletePendingSale(first.requestId)

    expect(await getPendingSale(first.requestId)).toBeUndefined()
    expect(await getPendingSales()).toEqual([second])
  })
})
