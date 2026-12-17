import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { createProductDraft, getProductPayload, type DraftImage } from '@/lib/products/productDraft'
import { createDraftPersistence } from '@/lib/products/productDraftLifecycle'
import {
  createProductDraft as saveDraft,
  getProductDraft,
  getProductDrafts,
  deleteProductDraft
} from '@/lib/products/productDrafts'
import {
  addPendingProduct,
  getPendingProduct,
  getPendingProducts,
  deletePendingProduct
} from '@/lib/products/pendingProducts'
import { submitPendingProduct } from '@/lib/products/productSubmission'
import type { SavedProductDraft } from '@/types/products/productDraftTypes'
import type { PendingProduct } from '@/types/products/pendingProductTypes'

function createDraft (): SavedProductDraft {
  const data = createProductDraft()
  const now = new Date().toISOString()

  return {
    id: data.id,
    createdAt: now,
    updatedAt: now,
    data
  }
}

async function preparePendingProduct (images: DraftImage[] = [], sendImages?: boolean): Promise<PendingProduct> {
  const draft = createDraft()

  draft.data.title = 'Producto de prueba'
  draft.data.costPrice = '100'
  draft.data.salePrice = '150'
  draft.data.mainCode = '123456'
  draft.data.images = images

  const pending: PendingProduct = {
    id: draft.id,
    createdAt: draft.createdAt,
    draft: draft.data,
    payload: getProductPayload(draft.data)
  }

  if (sendImages !== undefined) {
    pending.sendImages = sendImages
  }

  await saveDraft(draft)
  await addPendingProduct(pending)

  return pending
}

function onPersistenceError (error: unknown): void {
  throw error
}

async function submitWithResponse (pending: PendingProduct, response: Response | null, retry = false, requests: RequestInit[] = []) {
  const fetchMock = spyOn(globalThis, 'fetch')

  fetchMock.mockImplementation(Object.assign(async () => {
    if (!response) throw new Error('Sin conexión')

    return response
  }, {
    preconnect: () => {}
  }))

  try {
    return await submitPendingProduct(pending, retry)
  } finally {
    for (const [, request] of fetchMock.mock.calls) {
      if (request) requests.push(request)
    }

    fetchMock.mockRestore()
  }
}

beforeEach(async () => {
  for (const pending of await getPendingProducts()) {
    await deletePendingProduct(pending.id)
  }

  for (const draft of await getProductDrafts()) {
    await deleteProductDraft(draft.id)
  }
})

describe('Persistencia de borradores de productos', () => {
  test('No almacena borradores vacíos', async () => {
    const draft = createDraft()
    const persistence = createDraftPersistence(draft, false, onPersistenceError)

    persistence.save(draft.data)
    await persistence.flush()

    expect(await getProductDrafts()).toHaveLength(0)
  })

  test('Conserva el orden de las escrituras', async () => {
    const draft = createDraft()
    const persistence = createDraftPersistence(draft, false, onPersistenceError)

    persistence.save({ ...draft.data, title: 'Primero' })
    persistence.save({ ...draft.data, title: 'Segundo' })
    persistence.save({ ...draft.data, title: 'Tercero' })

    await persistence.flush()

    expect((await getProductDraft(draft.id))?.data.title).toBe('Tercero')
    expect(await getProductDrafts()).toHaveLength(1)
  })

  test('Permite recuperar y continuar editando un borrador', async () => {
    const draft = createDraft()
    draft.data.title = 'Producto original'

    await saveDraft(draft)

    const recovered = await getProductDraft(draft.id)

    expect(recovered).toEqual(draft)

    const persistence = createDraftPersistence(recovered!, true, onPersistenceError)

    persistence.save({
      ...recovered!.data,
      title: 'Producto modificado'
    })

    await persistence.flush()

    expect((await getProductDraft(draft.id))?.data.title).toBe('Producto modificado')
  })

  test('No recrea un borrador eliminado', async () => {
    const draft = createDraft()
    draft.data.title = 'Producto original'

    await saveDraft(draft)

    const persistence = createDraftPersistence(draft, true, onPersistenceError)

    await deleteProductDraft(draft.id)

    persistence.save({
      ...draft.data,
      title: 'Producto eliminado'
    })

    await persistence.flush()

    expect(await getProductDraft(draft.id)).toBeUndefined()
  })
})

describe('Recuperación de productos pendientes', () => {
  test('Impide duplicar una operación pendiente', async () => {
    const pending = await preparePendingProduct()

    const results = await Promise.allSettled([
      addPendingProduct(pending)
    ])

    expect(results[0]?.status).toBe('rejected')
    expect(await getPendingProducts()).toEqual([pending])
  })

  test('Conserva el borrador y la operación si falla la conexión', async () => {
    const pending = await preparePendingProduct()

    const result = await submitWithResponse(pending, null)

    expect(result.status).toBe('unknown')
    expect(await getPendingProduct(pending.id)).toEqual(pending)
    expect(await getProductDraft(pending.id)).toBeDefined()
  })

  test('Conserva el borrador ante un rechazo inicial', async () => {
    const pending = await preparePendingProduct()

    const result = await submitWithResponse(pending, Response.json({
      success: false,
      message: 'Datos inválidos'
    }, { status: 400 }))

    expect(result.status).toBe('rejected')
    expect(await getPendingProduct(pending.id)).toBeUndefined()
    expect(await getProductDraft(pending.id)).toBeDefined()
  })

  test('Conserva la operación ante un rechazo durante el reintento', async () => {
    const pending = await preparePendingProduct()

    const result = await submitWithResponse(pending, Response.json({
      success: false,
      message: 'Datos inválidos'
    }, { status: 400 }), true)

    expect(result.status).toBe('rejected')
    expect(await getPendingProduct(pending.id)).toEqual(pending)
    expect(await getProductDraft(pending.id)).toBeDefined()
  })

  test('Elimina el borrador y la operación al confirmar la creación', async () => {
    const pending = await preparePendingProduct()

    const result = await submitWithResponse(pending, Response.json({
      success: true,
      product: pending.payload
    }), true)

    expect(result.status).toBe('created')
    expect(await getPendingProduct(pending.id)).toBeUndefined()
    expect(await getProductDraft(pending.id)).toBeUndefined()
  })
})

describe('Envío persistente de imágenes', () => {
  function createImages (): DraftImage[] {
    return ['Primera imagen', 'Segunda imagen'].map((content) => ({
      id: crypto.randomUUID(),
      file: new File([content], 'image.png', {
        type: 'image/png'
      })
    }))
  }

  test('Permite crear intencionalmente un producto sin imágenes', async () => {
    const pending = await preparePendingProduct([], true)
    const requests: RequestInit[] = []

    const result = await submitWithResponse(
      pending,
      Response.json({
        success: true,
        product: pending.payload
      }),
      false,
      requests
    )

    expect(result.status).toBe('created')
    expect(requests).toHaveLength(1)
    expect(requests[0]?.body).toBe(JSON.stringify(pending.payload))
    expect(await getPendingProduct(pending.id)).toBeUndefined()
  })

  test('Mantiene el formato original de las operaciones antiguas', async () => {
    const pending = await preparePendingProduct(createImages())
    const requests: RequestInit[] = []

    const result = await submitWithResponse(
      pending,
      null,
      true,
      requests
    )

    expect(result.status).toBe('unknown')
    expect(requests).toHaveLength(1)
    expect(requests[0]?.body).toBe(JSON.stringify(pending.payload))
    expect(await getPendingProduct(pending.id)).toBeDefined()
  })

  test('Recupera las imágenes originales y su orden al reintentar', async () => {
    const images = createImages()
    const pending = await preparePendingProduct(images, true)
    const requests: RequestInit[] = []

    const first = await submitWithResponse(
      pending,
      null,
      false,
      requests
    )

    expect(first.status).toBe('unknown')

    const recovered = await getPendingProduct(pending.id)

    expect(recovered).toBeDefined()
    expect(recovered?.sendImages).toBe(true)
    expect(recovered?.draft.images).toHaveLength(2)

    const retry = await submitWithResponse(
      recovered!,
      Response.json({
        success: true,
        product: pending.payload
      }),
      true,
      requests
    )

    expect(retry.status).toBe('created')
    expect(requests).toHaveLength(2)

    for (const request of requests) {
      expect(request.body).toBeInstanceOf(FormData)

      const form = request.body as FormData
      const files = form.getAll('images')

      expect(form.get('product')).toBe(JSON.stringify(pending.payload))
      expect(files).toHaveLength(images.length)

      for (const [index, file] of files.entries()) {
        if (typeof file === 'string') {
          throw new Error('Se esperaba un archivo')
        }

        expect(file.name).toBe(images[index].id)
        expect(file.type).toBe(images[index].file.type)
        expect(await file.text()).toBe(await images[index].file.text())
      }
    }

    expect(await getPendingProduct(pending.id)).toBeUndefined()
    expect(await getProductDraft(pending.id)).toBeUndefined()
  })
})
