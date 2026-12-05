import type { SalePayload } from '@/types/sales/saleTypes'
import { createSale } from '../api'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { convertToCurrency, getExchangeRate } from '../currencies'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { calculatePaymentsTotal } from './newSaleUtils'

export async function checkout () {
  const {
    documentType,
    saleType, 
    currency,
    subtotal,
    totalDiscount = 0,
    generalDiscount = 0,
    generalDiscountAmount = 0,
    generalDiscountType,
    total,
    taxableNet,
    exemptNet,
    ivaAmount,
    listedItems,
    payments
  } = useNewSaleStore.getState()

  const payloadPayments = payments
    .filter((p) => Number(p.amountPaid) > 0)
    .map((p) => ({
      paymentMethod: p.paymentMethod.toUpperCase(),
      currency: p.currency,
      amountPaid: p.amountPaid,
      exchangeRate: getExchangeRate(p.currency)
    }))

  const totalPayments = calculatePaymentsTotal(payloadPayments)
  const exchangeRate = getExchangeRate()!

  if (!documentType || !saleType || !currency || !subtotal || totalPayments < Number(total)) {
    throw new Error('Faltan datos importantes para completar la venta')
  }

  function toSaleCurrency (amount: string | number) {
    return Math.round(
      convertToCurrency(Number(amount), DEFAULT_CURRENCY, currency)
    )
  }
  
  const payload: SalePayload = {
    documentType,
    saleType, 
    currency,
    exchangeRate,
    
    // userId: user?.id || null,
    userId: null,
    // cashierId: user?.id || 'default_cashier', 
    cashierId: 'default_cashier', 
    clientId: null,
    
    subtotal: toSaleCurrency(subtotal),
    totalDiscount: toSaleCurrency(totalDiscount),
    generalDiscount: toSaleCurrency(generalDiscount),
    generalDiscountType,
    generalDiscountAmount: toSaleCurrency(generalDiscountAmount),
    total: toSaleCurrency(total),
    taxableNet: toSaleCurrency(taxableNet),
    exemptNet: toSaleCurrency(exemptNet),
    ivaAmount: toSaleCurrency(ivaAmount),
    
    details: listedItems.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      unitPriceAtMoment: Math.round(Number(item.unitPriceAtMoment)),
      ivaRate: item.ivaRate,
      discount: item.discount,
      discountType: item.discountType,
      currency: item.product.saleCurrency,
      snapshot: JSON.stringify(item.product)
    })),
    
    payments: payloadPayments
  }
  
  console.log(payload)
  return
  
  try {
    await createSale(payload)
    // reiniciar la store, por ejemplo (aunque si solo guardas y no quieres salir no debería)
  } catch (err) {
    console.error('Error al guardar:', err)
  }
}
