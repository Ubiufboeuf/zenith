/* eslint-disable @typescript-eslint/no-explicit-any */
import { sync } from '@/lib/sync'
import { API_URL } from '@/constants/envConstants'
import type { ProductWithCodes, ProductImage } from '@/types/products/productTypes'
import type { Sale, SalePayload } from '@/types/sales/saleTypes'
import type { ProductCreationPayload, DraftImage } from '@/lib/products/productDraft'

export class SaleResultUnknownError extends Error {}

export class SaleRejectedError extends Error {}

export class SaleConflictError extends SaleResultUnknownError {}

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function createSale (payload: SalePayload, requestId: string): Promise<{ success: true; saleId: string }> {
  let res: Response
  let data

  try {
    res = await fetch(`${API_URL}/sales`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': requestId
      },
      body: JSON.stringify(payload)
    })

    data = await res.json()
  } catch {
    throw new SaleResultUnknownError(
      'No se pudo confirmar el guardado de la venta'
    )
  }

  if (
    res.ok &&
    data?.success === true &&
    typeof data.saleId === 'string' &&
    UUID_V4_PATTERN.test(data.saleId)
  ) {
    sync.invalidate('products')
    sync.invalidate('sales')
    return {
      success: true,
      saleId: data.saleId
    }
  }

  const message = typeof data?.message === 'string'
    ? data.message
    : undefined

  if (res.status === 409) {
    throw new SaleConflictError(
      message ?? 'Conflicto en la operación de venta'
    )
  }

  if (res.status === 400 && data?.success === false) {
    throw new SaleRejectedError(
      message ?? 'La venta fue rechazada'
    )
  }

  throw new SaleResultUnknownError(
    'No se pudo determinar el estado de la venta'
  )
}

export function structureSaleByApiSale (apiSale: any): Sale | undefined {
  return {
    id: apiSale.id,
    clientId: apiSale.clientId,
    createdAt: apiSale.createdAt,
    currency: apiSale.currency,
    exchangeRate: apiSale.exchangeRate ?? null,
    documentNumber: apiSale.documentNumber,
    documentSerie: apiSale.documentSerie,
    documentType: apiSale.documentType,
    generalDiscount: apiSale.generalDiscount,
    generalDiscountType: apiSale.generalDiscountType,
    generalDiscountAmount: apiSale.generalDiscountAmount,
    lastModified: apiSale.lastModified,
    paymentStatus: apiSale.paymentStatus,
    saleType: apiSale.saleType,
    status: apiSale.status,
    subtotal: apiSale.subtotal,
    total: apiSale.total,
    totalDiscount: apiSale.totalDiscount,
    taxableNet: apiSale.taxableNet,
    exemptNet: apiSale.exemptNet,
    ivaAmount: apiSale.ivaAmount,
    userId: apiSale.userId
  }
}

export function structureProductByApiProduct (apiProduct: any): ProductWithCodes | undefined {
  return {
    id: apiProduct.id,
    coverImageId: apiProduct.coverImageId ?? null,
    brand: apiProduct.brand,
    category: apiProduct.category,
    codes: apiProduct.codes ?? [],
    costCurrency: apiProduct.costCurrency,
    costPrice: apiProduct.costPrice,
    provider: apiProduct.provider,
    saleCurrency: apiProduct.saleCurrency,
    salePrice: apiProduct.salePrice,
    stock: apiProduct.stock,
    subtitle: apiProduct.subtitle,
    title: apiProduct.title
  }
}

export async function getProducts (signal?: AbortSignal): Promise<ProductWithCodes[] | undefined> {
  if (typeof window !== 'undefined') {
    const local = await sync.read('products')
    if (signal?.aborted) return
    if (local) return sortProducts(local.items)
  }
  const products: ProductWithCodes[] = []
  const cursors = new Set<string>()

  let cursor: string | null = null

  try {
    do {
      const params = new URLSearchParams({
        limit: '100',
        include: 'codes'
      })

      if (cursor) params.set('cursor', cursor)

      const res = await fetch(`${API_URL}/products?${params}`, { signal })
      const data = await res.json()

      if (!res.ok || data.success !== true || !Array.isArray(data.products)) {
        throw new Error(data.message ?? 'Error recuperando los productos')
      }

      for (const apiProduct of data.products) {
        const product = structureProductByApiProduct(apiProduct)

        if (product) products.push(product)
      }

      cursor = data.nextCursor ?? null

      if (cursor !== null) {
        if (typeof cursor !== 'string' || cursors.has(cursor)) {
          throw new Error('Cursor inválido o repetido')
        }

        cursors.add(cursor)
      }
    } while (cursor !== null)

    return sortProducts(products)
  } catch (err) {
    if (signal?.aborted) return undefined
    console.error('Error recuperando los productos:', err)
    return undefined
  }
}

function sortProducts (products: ProductWithCodes[]) {
  return [...products].sort((a, b) => {
    const codeA = a.codes.find(code => code?.isMain)?.code ?? ''
    const codeB = b.codes.find(code => code?.isMain)?.code ?? ''
    return codeA.localeCompare(codeB) || a.id.localeCompare(b.id)
  })
}

export type ProductCreationResult = {
  status: 'created' | 'rejected' | 'unknown'
  message: string
}

export async function createProduct (payload: ProductCreationPayload, images: DraftImage[] = []): Promise<ProductCreationResult> {
  try {
    const request: RequestInit = {
      method: 'POST'
    }

    if (images.length) {
      const form = new FormData()

      form.append('product', JSON.stringify(payload))

      for (const image of images) {
        const file = new File([image.file], image.id, {
          type: image.file.type,
          lastModified: image.file.lastModified
        })

        form.append('images', file)
      }

      request.body = form
    } else {
      request.headers = {
        'Content-Type': 'application/json'
      }

      request.body = JSON.stringify(payload)
    }

    const res = await fetch(`${API_URL}/products`, request)
    const data = await res.json()

    if (res.ok && data.success === true && data.product?.id === payload.id) {
      sync.invalidate('products')
      return {
        status: 'created',
        message: 'Producto creado correctamente'
      }
    }

    if (res.status === 400 && data.success === false) {
      return {
        status: 'rejected',
        message: data.message ?? 'El producto contiene datos inválidos'
      }
    }

    return {
      status: 'unknown',
      message: data.message ?? 'No se pudo confirmar la creación del producto'
    }
  } catch {
    return {
      status: 'unknown',
      message: 'No se pudo confirmar la creación del producto'
    }
  }
}

export async function getProduct (id: string, signal?: AbortSignal, fresh = false): Promise<ProductWithCodes | null> {
  if (!fresh && typeof window !== 'undefined') {
    const product = await sync.readOne('products', id)
    if (signal?.aborted) throw new DOMException('Operación cancelada', 'AbortError')
    if (product) return product
  }
  const response = await fetch(`${API_URL}/products/${encodeURIComponent(id)}?include=codes`, { signal, cache: 'no-store' })

  if (response.status === 404) return null

  if (!response.ok) {
    throw new Error('Error recuperando el producto')
  }

  const data = await response.json()

  if (data.success !== true || !data.product) {
    throw new Error('Respuesta de producto inválida')
  }

  const product = structureProductByApiProduct(data.product)

  if (!product || product.id !== id) {
    throw new Error('Producto inválido')
  }

  return product
}

export async function getProductImages (id: string, signal?: AbortSignal): Promise<ProductImage[]> {
  const response = await fetch(`${API_URL}/products/${encodeURIComponent(id)}/images`, { signal, cache: 'no-store' })

  if (!response.ok) {
    throw new Error('Error recuperando la galería')
  }

  const data = await response.json()

  if (data.success !== true || !Array.isArray(data.images)) {
    throw new Error('Respuesta de imágenes inválida')
  }

  const images: ProductImage[] = data.images

  return [...images].sort((a, b) => a.position - b.position)
}

export async function updateProduct (before: ProductCreationPayload, after: ProductCreationPayload, images?: { before: string[], after: string[] }, uploads: DraftImage[] = []) {
  const payload = { before, after, images }
  const request: RequestInit = { method: 'PUT' }
  if (uploads.length) {
    const form = new FormData()
    form.append('product', JSON.stringify(payload))
    for (const image of uploads) form.append('images', image.file, image.id)
    request.body = form
  } else {
    request.headers = { 'Content-Type': 'application/json' }
    request.body = JSON.stringify(payload)
  }
  let response: Response
  try {
    response = await fetch(`${API_URL}/products/${encodeURIComponent(before.id)}`, request)
  } catch (error) {
    console.error('Error de conexión al actualizar el producto', error)
    throw new Error('No se pudo conectar con Aegis para confirmar los cambios. Revisá la conexión y reintentá sin salir de la edición.')
  }

  const result = await response.json().catch(() => null)
  if (!response.ok || result?.success !== true || result.id !== before.id) {
    throw new Error(result?.message ?? `No se pudo confirmar la actualización (HTTP ${response.status}).`)
  }
  sync.invalidate('products')
}
