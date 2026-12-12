import { describe, expect, test } from 'bun:test'
import { buildSalePayload } from '@/lib/sales/checkout'
import { convertToCurrency, getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { calculatePaymentsTotal, calculateSaleSummary, calculatePaymentAmountToCoverRest } from '@/lib/sales/newSaleUtils'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import type { Currency } from '@/types/currencyTypes'
import type { Payment } from '@/types/sales/saleTypes'

type Draft = Parameters<typeof buildSalePayload>[0]

function payment (currency: Currency, amountPaid: number, id: string = currency): Payment {
  return { id, currency, amountPaid, paymentMethod: 'CASH' }
}

function draft (currency: Currency, total: number, payments: Payment[]): Draft {
  const productId = 'c65b575b-5c1c-4dc2-88a8-a39a1237b180'

  return {
    documentType: 'RECEIPT',
    saleType: 'IMMEDIATE',
    currency,
    generalDiscount: 0,
    generalDiscountType: '%',
    listedItems: [{
      id: productId,
      productId,
      quantity: 1,
      unitPriceAtMoment: total,
      ivaRate: 22,
      discount: 0,
      discountType: '%',
      enabled: true,
      product: {
        id: productId,
        title: 'Producto de prueba',
        subtitle: '',
        provider: '',
        brand: '',
        category: '',
        costPrice: 0,
        costCurrency: currency,
        salePrice: total,
        saleCurrency: currency,
        stock: 10,
        codes: []
      }
    }],
    payments
  }
}

const cases: { name: string, currency: Currency, total: number, payments: Payment[], rest: number }[] = [
  { name: 'USD exacto', currency: 'USD', total: 120, payments: [payment('USD', 120)], rest: 0 },
  { name: 'UYU equivalente exacto', currency: 'USD', total: 120, payments: [payment('UYU', 4855)], rest: 0 },
  { name: 'UYU un centésimo menos', currency: 'USD', total: 120, payments: [payment('UYU', 4854)], rest: -1 },
  { name: 'UYU un centésimo más', currency: 'USD', total: 120, payments: [payment('UYU', 4856)], rest: 1 },
  { name: 'USD un centésimo menos', currency: 'USD', total: 120, payments: [payment('USD', 119)], rest: -40 },
  { name: 'Tres monedas exactas', currency: 'USD', total: 120, payments: [payment('USD', 50), payment('EUR', 50), payment('UYU', 564)], rest: 0 },
  { name: 'Tres monedas con faltante', currency: 'USD', total: 120, payments: [payment('USD', 50), payment('EUR', 50), payment('UYU', 563)], rest: -1 },
  { name: 'Tres monedas con vuelto', currency: 'USD', total: 120, payments: [payment('USD', 50), payment('EUR', 50), payment('UYU', 565)], rest: 1 },
  { name: 'EUR exacto', currency: 'EUR', total: 120, payments: [payment('EUR', 120)], rest: 0 },
  { name: 'UYU exacto', currency: 'UYU', total: 120, payments: [payment('UYU', 120)], rest: 0 }
]

describe('Saldo de cobro', () => {
  for (const entry of cases) {
    test(entry.name, () => {
      const input = draft(entry.currency, entry.total, entry.payments)
      const summary = calculateSaleSummary(input.listedItems, 0, '%', entry.currency)
      const required = Math.round(convertToCurrency(summary.total, entry.currency, DEFAULT_CURRENCY))
      const rest = calculatePaymentsTotal(entry.payments) - required

      expect(rest).toBe(entry.rest)

      if (rest < 0) {
        expect(() => buildSalePayload(input)).toThrow('Pagos insuficientes')
      } else {
        expect(buildSalePayload(input).total).toBe(entry.total)
      }
    })
  }

  test('El faltante subcentavo visible en USD no equivale a saldo cero', () => {
    const rest = -1
    const converted = convertToCurrency(Math.abs(rest), DEFAULT_CURRENCY, 'USD')

    expect(Math.round(converted)).toBe(0)
    expect(rest).not.toBe(0)
    expect(getAmountToDisplayFromDefaultCurrency(Math.abs(rest), 'USD'))
      .toBe(getAmountToDisplayFromDefaultCurrency(0, 'USD'))
  })

  test('Resto completa un centésimo faltante en UYU', () => {
    const payments = [payment('UYU', 4854)]
    expect(calculatePaymentAmountToCoverRest(payments, 'UYU', 4855)).toBe(4855)
  })

  test('Resto completa una fracción no representable en USD', () => {
    const payments = [payment('UYU', 4854), payment('USD', 0)]
    const amount = calculatePaymentAmountToCoverRest(payments, 'USD', 4855)
    expect(amount).toBe(1)
    expect(calculatePaymentsTotal([payments[0], payment('USD', amount)])).toBeGreaterThanOrEqual(4855)
  })

  test('Resto no cambia un pago cuando la venta ya está cubierta', () => {
    expect(calculatePaymentAmountToCoverRest([payment('USD', 120)], 'USD', 4855)).toBe(120)
  })

  test('Resto completa un pago mixto existente', () => {
    const payments = [payment('USD', 50), payment('EUR', 50), payment('UYU', 563)]
    expect(calculatePaymentAmountToCoverRest(payments, 'UYU', 4855)).toBe(564)
  })
})
