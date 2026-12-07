import type { ListedItem } from '@/components/sales/new/ListView'
import type { Payment } from '@/types/sales/saleTypes'
import { convertToCurrency } from '../currencies'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import type { Currency, DiscountType } from '@/types/currencyTypes'
import { toMinorUnits } from '@/utils/currencies'

export function calculateLineTotal (item: ListedItem, applyDiscount?: boolean): number {
  const { unitPriceAtMoment, discount, quantity } = item

  const rawTotal = unitPriceAtMoment * quantity

  if (!applyDiscount) return rawTotal
  return rawTotal * (1 - discount / 100)
}

export function calculateLineIva (item: ListedItem, applyDiscount?: boolean): number {
  const total = calculateLineTotal(item, applyDiscount)
  const { ivaRate } = item

  const net = total / (1 + ivaRate / 100)

  return total - net
}

export function calculateLineNet (item: ListedItem, applyDiscount?: boolean): number {
  const total = calculateLineTotal(item, applyDiscount)
  const { ivaRate } = item

  return total / (1 + ivaRate / 100)
}

export function calculatePaymentsTotal (payments: Pick<Payment, 'amountPaid' | 'currency'>[]): number {
  return Math.round(
    payments.reduce((acc, payment) =>
      acc + convertToCurrency(
        payment.amountPaid,
        payment.currency,
        DEFAULT_CURRENCY
      ), 0
    )
  )
}

export function calculateSaleSummary (listedItems: ListedItem[], generalDiscount: number, generalDiscountType: DiscountType, currency: Currency) {
  let rawSubtotal = 0
  let rawItemsTotal = 0
  let taxableNetSum = 0
  let exemptNetSum = 0

  for (const item of listedItems) {
    if (!item.enabled || item.unitPriceAtMoment === 0) continue

    const itemCurrency = item.product.saleCurrency

    rawSubtotal += convertToCurrency(
      calculateLineTotal(item, false),
      itemCurrency,
      currency
    )

    const lineTotal = convertToCurrency(
      calculateLineTotal(item, true),
      itemCurrency,
      currency
    )

    const lineNet = lineTotal / (1 + item.ivaRate / 100)

    rawItemsTotal += lineTotal

    if (item.ivaRate === 0) {
      exemptNetSum += lineNet
    } else {
      taxableNetSum += lineNet
    }
  }

  const subtotal = Math.round(rawSubtotal)
  const itemsTotal = Math.round(rawItemsTotal)

  const requestedDiscount = generalDiscountType === '%'
    ? Math.round(itemsTotal * generalDiscount / 100)
    : toMinorUnits(generalDiscount)

  const isGeneralDiscountValid =
    Number.isFinite(generalDiscount) &&
    generalDiscount >= 0 &&
    (generalDiscountType !== '%' || generalDiscount <= 100) &&
    requestedDiscount <= itemsTotal

  const generalDiscountAmount = isGeneralDiscountValid
    ? requestedDiscount
    : 0

  const total = itemsTotal - generalDiscountAmount
  const totalDiscount = subtotal - total

  const factor = rawItemsTotal > 0
    ? total / rawItemsTotal
    : 0

  const exemptNet = Math.round(exemptNetSum * factor)

  const combinedNet = Math.round(
    (taxableNetSum + exemptNetSum) * factor
  )

  const taxableNet = combinedNet - exemptNet
  const ivaAmount = total - combinedNet

  return {
    subtotal,
    totalDiscount,
    generalDiscountAmount,
    taxableNet,
    exemptNet,
    ivaAmount,
    total,
    isGeneralDiscountValid
  }
}
