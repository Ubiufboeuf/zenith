/* eslint-disable @typescript-eslint/no-explicit-any */
import { API_URL } from '@/constants/envConstants'
import type { ProductWithCodes } from '@/types/products/productTypes'
import type { Sale, SalePayload } from '@/types/sales/saleTypes'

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
