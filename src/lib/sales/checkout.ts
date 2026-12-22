import { useSettings } from '@/stores/settingsStore'
import { selectedPack } from '@/lib/products/packages'
import { v4 } from 'uuid'
import type { SalePayload } from '@/types/sales/saleTypes'
import { createSale, SaleRejectedError, SaleResultUnknownError } from '../api'
import { addPendingSale, completePendingSale, deletePendingSale, getPendingSale, getPendingSaleByDraftId } from './pendingSales'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { convertToCurrency, getExchangeRate } from '../currencies'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { calculatePaymentsTotal, calculateSaleSummary } from './newSaleUtils'
import { toMinorUnits } from '@/utils/currencies'
import { publishSaleDraftEvent } from './saleDraftChannel'

type SaleDraftData = Pick<
  ReturnType<typeof useNewSaleStore.getState>,
  | 'documentType'
  | 'saleType'
  | 'currency'
  | 'generalDiscount'
  | 'generalDiscountType'
  | 'listedItems'
  | 'payments'
>

export function buildSalePayload (draft: SaleDraftData): SalePayload {
  const {
    documentType,
    saleType,
    currency,
    generalDiscount = 0,
    generalDiscountType,
    listedItems,
    payments
  } = draft

  const payloadPayments = payments
    .filter((p) => Number(p.amountPaid) > 0)
    .map((p) => ({
      paymentMethod: p.paymentMethod.toUpperCase(),
      currency: p.currency,
      amountPaid: p.amountPaid,
      exchangeRate: getExchangeRate(p.currency)
    }))

  const totalPayments = calculatePaymentsTotal(payloadPayments)

  if (!documentType || !saleType || !currency) {
    throw new Error('Faltan datos importantes para completar la venta')
  }

  const exchangeRate = getExchangeRate(currency)
  if (exchangeRate === undefined) {
    throw new Error('No se encontró la cotización de la moneda')
  }

  if (listedItems.some((item) => item.enabled && !Number.isInteger(item.discount))) {
    throw new Error('Los descuentos individuales deben ser porcentajes enteros')
  }

  const summary = calculateSaleSummary(
    listedItems,
    generalDiscount,
    generalDiscountType,
    currency
  )

  if (!summary.isGeneralDiscountValid) {
    throw new Error('El descuento general no es válido')
  }

  const totalInDefaultCurrency = Math.round(
    convertToCurrency(summary.total, currency, DEFAULT_CURRENCY)
  )

  if (totalPayments < totalInDefaultCurrency) {
    throw new Error('Pagos insuficientes para completar la venta')
  }

  const { packages, packageAutoOpen } = useSettings.getState()
  const payload: SalePayload = {
    ...(!packages || !packageAutoOpen ? { autoOpenBoxes: false } : {}),
    documentType,
    saleType,
    currency,
    exchangeRate,

    userId: null,
    cashierId: 'default_cashier',
    clientId: null,

    subtotal: summary.subtotal,
    totalDiscount: summary.totalDiscount,

    generalDiscount: generalDiscountType === '%'
      ? generalDiscount
      : toMinorUnits(generalDiscount),

    generalDiscountType,
    generalDiscountAmount: summary.generalDiscountAmount,

    total: summary.total,
    taxableNet: summary.taxableNet,
    exemptNet: summary.exemptNet,
    ivaAmount: summary.ivaAmount,

    details: listedItems
      .filter((item) => item.enabled)
      .map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        ...(item.pack ? { pack: selectedPack(item.quantity, item.pack) } : {}),
        unitPriceAtMoment: Math.round(Number(item.unitPriceAtMoment)),
        ivaRate: item.ivaRate,
        discount: item.discount,
        discountType: item.discountType,
        currency: item.product.saleCurrency,
        snapshot: JSON.stringify(item.product)
      })),

    payments: payloadPayments
  }

  return payload
}

async function clearPendingSale (requestId: string) {
  try {
    await deletePendingSale(requestId)
  } catch {
    throw new SaleResultUnknownError(
      'No se pudo finalizar la operación en el almacenamiento local'
    )
  }
}

async function finalizeSale (pending: PendingSale) {
  try {
    await completePendingSale(pending)
  } catch {
    throw new SaleResultUnknownError(
      'No se pudo finalizar la operación en el almacenamiento local'
    )
  }
}

export async function checkout (draftId: string) {
  const draft = useNewSaleStore.getState()
  const payload = buildSalePayload(draft)

  const pendingSale: PendingSale = {
    requestId: v4(),
    draftId,
    createdAt: new Date().toISOString(),
    payload
  }

  try {
    await addPendingSale(pendingSale)
  } catch (error) {
    const existing = await getPendingSaleByDraftId(draftId)

    if (existing) {
      throw new SaleResultUnknownError(
        'Este borrador ya tiene una operación pendiente'
      )
    }

    throw error
  }

  let result

  try {
    result = await createSale(
      pendingSale.payload,
      pendingSale.requestId
    )
  } catch (error) {
    if (error instanceof SaleRejectedError) {
      await clearPendingSale(pendingSale.requestId)
    }

    throw error
  }

  await finalizeSale(pendingSale)

  publishSaleDraftEvent({
    type: 'completed',
    draftId: pendingSale.draftId,
    saleId: result.saleId
  })

  return result
}

export async function retryPendingSale (requestId: string) {
  const pendingSale = await getPendingSale(requestId)

  if (!pendingSale) {
    throw new Error('No se encontró la operación pendiente')
  }

  const result = await createSale(
    pendingSale.payload,
    pendingSale.requestId
  )

  await finalizeSale(pendingSale)

  publishSaleDraftEvent({
    type: 'completed',
    draftId: pendingSale.draftId,
    saleId: result.saleId
  })

  return result
}

export async function retryPendingSaleByDraftId (draftId: string) {
  const operation = await getPendingSaleByDraftId(draftId)
  if (!operation) throw new Error('No se encontró la operación pendiente. Volvé a abrir el borrador.')
  return retryPendingSale(operation.requestId)
}
