import { useSettings, defaults } from '@/stores/settingsStore'
import { v4 } from 'uuid'
import 'fake-indexeddb/auto'
import { afterAll, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { checkout, retryPendingSale, retryPendingSaleByDraftId } from '@/lib/sales/checkout'
import { SaleConflictError, SaleRejectedError, SaleResultUnknownError } from '@/lib/api'
import { getPendingSales, deletePendingSale } from '@/lib/sales/pendingSales'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { getSaleDraft, saveSaleDraft } from '@/lib/sales/saleDrafts'
import { getSaleDraftData } from '@/lib/sales/saleDraftData'

const fetchMock = spyOn(globalThis, 'fetch')
type FetchImplementation = (
  ...args: Parameters<typeof fetch>
) => ReturnType<typeof fetch>

function mockFetchImplementation (implementation: FetchImplementation) {
  fetchMock.mockImplementation(
    Object.assign(implementation, {
      preconnect: () => {}
    })
  )
}

beforeEach(async () => {
  fetchMock.mockReset()

  // Impedir peticiones reales durante las pruebas.
  mockFetchImplementation(async () => {
    throw new Error('Petición no configurada')
  })

  for (const sale of await getPendingSales()) {
    await deletePendingSale(sale.requestId)
  }

  useNewSaleStore.setState(
    useNewSaleStore.getInitialState(),
    true
  )

  const productId = v4()

  useNewSaleStore.setState({
    listedItems: [{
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
    }],
    payments: [{
      id: v4(),
      paymentMethod: 'CASH',
      currency: DEFAULT_CURRENCY,
      amountPaid: 10000
    }]
  })
})

afterAll(() => {
  fetchMock.mockRestore()
})

describe('Registro de ventas', () => {
  test('Persiste la operación antes de enviarla', async () => {
    const draftId = v4()
    const saleId = v4()

    mockFetchImplementation(async (_, options) => {
      const pending = await getPendingSales()
      const operation = pending[0]

      if (!operation) {
        throw new Error('Operación no persistida')
      }

      expect(pending).toHaveLength(1)
      expect(operation.draftId).toBe(draftId)

      expect(
        new Headers(options?.headers).get('Idempotency-Key')
      ).toBe(operation.requestId)

      expect(options?.body).toBe(
        JSON.stringify(operation.payload)
      )

      return Response.json({
        success: true,
        saleId
      })
    })

    expect(await checkout(draftId)).toEqual({
      success: true,
      saleId
    })

    expect(await getPendingSales()).toHaveLength(0)
  })

  test('Elimina una operación rechazada inicialmente', async () => {
    fetchMock.mockResolvedValue(Response.json({
      success: false,
      message: 'Venta inválida'
    }, {
      status: 400
    }))

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleRejectedError)

    expect(await getPendingSales()).toHaveLength(0)
  })

  test('Conserva la operación ante un conflicto', async () => {
    fetchMock.mockResolvedValue(Response.json({
      success: false,
      message: 'Conflicto'
    }, {
      status: 409
    }))

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleConflictError)

    expect(await getPendingSales()).toHaveLength(1)
  })

  test('Conserva la operación ante un error del servidor', async () => {
    fetchMock.mockResolvedValue(Response.json({
      success: false
    }, {
      status: 500
    }))

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    expect(await getPendingSales()).toHaveLength(1)
  })

  test('Conserva la operación si falla la conexión', async () => {
    fetchMock.mockRejectedValue(
      new Error('Error de conexión')
    )

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    expect(await getPendingSales()).toHaveLength(1)
  })

  test('No confirma una venta sin saleId', async () => {
    fetchMock.mockResolvedValue(Response.json({
      success: true
    }))

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    expect(await getPendingSales()).toHaveLength(1)
  })

  test('No vuelve a enviar un borrador pendiente', async () => {
    const draftId = v4()

    fetchMock.mockRejectedValue(
      new Error('Error de conexión')
    )

    await expect(
      checkout(draftId)
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    await expect(
      checkout(draftId)
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(await getPendingSales()).toHaveLength(1)
  })
  
  test('Elimina el borrador al confirmar la venta', async () => {
    const draftId = v4()
    const now = new Date().toISOString()

    await saveSaleDraft({
      draftId,
      createdAt: now,
      updatedAt: now,
      data: getSaleDraftData()
    })

    fetchMock.mockResolvedValue(Response.json({
      success: true,
      saleId: v4()
    }))

    await checkout(draftId)

    expect(await getSaleDraft(draftId)).toBeUndefined()
    expect(await getPendingSales()).toHaveLength(0)
  })

  test('Conserva el borrador ante un rechazo inicial', async () => {
    const draftId = v4()
    const now = new Date().toISOString()

    const draft = {
      draftId,
      createdAt: now,
      updatedAt: now,
      data: getSaleDraftData()
    }

    await saveSaleDraft(draft)

    fetchMock.mockResolvedValue(Response.json({
      success: false,
      message: 'Venta inválida'
    }, {
      status: 400
    }))

    await expect(checkout(draftId))
      .rejects.toBeInstanceOf(SaleRejectedError)

    expect(await getSaleDraft(draftId)).toEqual(draft)
    expect(await getPendingSales()).toHaveLength(0)
  })

  test('Conserva el borrador hasta confirmar una operación incierta', async () => {
    const draftId = v4()
    const now = new Date().toISOString()

    const draft = {
      draftId,
      createdAt: now,
      updatedAt: now,
      data: getSaleDraftData()
    }

    await saveSaleDraft(draft)

    await expect(checkout(draftId))
      .rejects.toBeInstanceOf(SaleResultUnknownError)

    const pending = (await getPendingSales())[0]

    expect(await getSaleDraft(draftId)).toEqual(draft)
    expect(pending.draftId).toBe(draftId)

    fetchMock.mockResolvedValue(Response.json({
      success: true,
      saleId: v4()
    }))

    await retryPendingSale(pending.requestId)

    expect(await getSaleDraft(draftId)).toBeUndefined()
    expect(await getPendingSales()).toHaveLength(0)
  })
})

describe('Recuperación de ventas pendientes', () => {
  async function createUncertainSale () {
    fetchMock.mockRejectedValue(new Error('Sin conexión'))

    await expect(
      checkout(v4())
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    const pending = (await getPendingSales())[0]

    if (!pending) {
      throw new Error('No se encontró la operación de prueba')
    }

    return pending
  }

  test('Recupera la operación utilizando sus datos originales', async () => {
    const pending = await createUncertainSale()
    const saleId = v4()

    useNewSaleStore.setState(
      useNewSaleStore.getInitialState(),
      true
    )

    mockFetchImplementation(async (_, options) => {
      expect(
        new Headers(options?.headers).get('Idempotency-Key')
      ).toBe(pending.requestId)

      expect(options?.body).toBe(
        JSON.stringify(pending.payload)
      )

      return Response.json({
        success: true,
        saleId
      })
    })

    expect(await retryPendingSale(pending.requestId)).toEqual({
      success: true,
      saleId
    })

    expect(await getPendingSales()).toHaveLength(0)
  })

  test('Conserva la operación ante un rechazo durante el reintento', async () => {
    const pending = await createUncertainSale()

    fetchMock.mockResolvedValue(Response.json({
      success: false
    }, {
      status: 400
    }))

    await expect(
      retryPendingSale(pending.requestId)
    ).rejects.toBeInstanceOf(SaleRejectedError)

    expect(await getPendingSales()).toEqual([pending])
  })

  test('Conserva la operación si vuelve a fallar la conexión', async () => {
    const pending = await createUncertainSale()

    await expect(
      retryPendingSale(pending.requestId)
    ).rejects.toBeInstanceOf(SaleResultUnknownError)

    expect(await getPendingSales()).toEqual([pending])
  })

  test('Reintentar desde el cobro usa el borrador y conserva la clave original', async () => {
    const pending = await createUncertainSale()
    const saleId = v4()
    mockFetchImplementation(async (_, options) => {
      expect(new Headers(options?.headers).get('Idempotency-Key')).toBe(pending.requestId)
      expect(options?.body).toBe(JSON.stringify(pending.payload))
      return Response.json({ success: true, saleId })
    })
    expect(await retryPendingSaleByDraftId(pending.draftId)).toEqual({ success: true, saleId })
    expect(await getPendingSales()).toHaveLength(0)
    await expect(retryPendingSaleByDraftId(pending.draftId)).rejects.toThrow()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('No envía operaciones inexistentes', async () => {
    await expect(
      retryPendingSale(v4())
    ).rejects.toThrow()

    expect(fetchMock).not.toHaveBeenCalled()
  })
})

test('Una venta mixta conserva la cantidad total, las cajas y la política al reintentar', async () => {
  const item = useNewSaleStore.getState().listedItems[0]
  useNewSaleStore.setState({
    listedItems: [{ ...item, quantity: 27, pack: { size: 25, count: 1 } }],
    payments: [{ id: v4(), paymentMethod: 'CASH', currency: 'UYU', amountPaid: 270000 }]
  })
  useSettings.setState({ packageAutoOpen: false })
  try {
    const draftId = v4()
    await checkout(draftId).catch(() => {})
    const [pending] = await getPendingSales()
    expect(pending.payload.autoOpenBoxes).toBe(false)
    expect(pending.payload.details[0]).toMatchObject({ quantity: 27, pack: { count: 1, size: 25 } })
    useSettings.setState(defaults)
    mockFetchImplementation(async (_, options) => {
      expect(options?.body).toBe(JSON.stringify(pending.payload))
      return Response.json({ success: true, saleId: v4() })
    })
    await retryPendingSale(pending.requestId)
  } finally {
    useSettings.setState(defaults)
  }
})
