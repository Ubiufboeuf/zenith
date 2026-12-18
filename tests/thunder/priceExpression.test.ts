import { test, expect } from 'bun:test'
import { calc } from '@mangufaf/zalk'
import { classifyQuery } from '../../src/lib/thunder/query'
import { applySalePrices, previewSalePrices } from '../../src/lib/sales/priceFormula'
import { findSuggestions } from '../../src/lib/thunder/suggestions'

const lines = [0, 10, 22].map(ivaRate => ({
  id: String(ivaRate), ivaRate, enabled: true, unitPriceAtMoment: 8700,
  product: { salePrice: 10000, costPrice: 5000, costCurrency: 'UYU' as const, saleCurrency: 'UYU' as const }
}))

function preview (input: string, items = lines) {
  const intent = classifyQuery(input)
  if (intent.kind !== 'price-formula') throw Error('Se esperaba una fórmula')
  return previewSalePrices(items, intent.expression, calc, price => price)
}

for (const [text, expected] of [
  ['original', [10000, 10000, 10000]],
  ['venta', [8700, 8700, 8700]],
  ['original sin iva', [10000, 9091, 8197]],
  ['original sin iva + iva', [10000, 10000, 10000]],
  ['original sin iva * iva', [10000, 10000, 10000]],
  ['original + 1.22', [10122, 10122, 10122]],
  ['original * 1.22', [12200, 12200, 12200]],
  ['original + iva', [10000, 11000, 12200]],
  ['compra con IVA * ganancia del 30%', [6500, 7150, 7930]],
  ['(venta original sin IVA) + IVA * ganancia de 1,3', [13000, 13000, 13000]],
  ['precio de venta original * iva', [10000, 11000, 12200]]
] as const) {
  test(text, () => {
    expect(preview('actualiza los precios: ' + text).map(row => row.nextPrice)).toEqual([...expected])
  })
}

test('asignación con ganancia sobre el original con IVA adicional', () => {
  const rows = preview('cambia los precios: venta = venta original + iva * ganancia de 1.3')
  expect(rows.map(row => row.nextPrice)).toEqual([13000, 14300, 15860])
  const updated = applySalePrices(lines, rows, new Set(['22']))
  expect(preview('venta = original', updated)[2].nextPrice).toBe(10000)
  expect(updated[2].unitPriceAtMoment).toBe(15860)
  expect(updated[0]).toBe(lines[0])
})

test('bloquea un cambio de IVA posterior a la vista previa', () => {
  const rows = preview('venta = original + iva')
  expect(() => applySalePrices(lines.map(line => ({ ...line, ivaRate: 0 })), rows, new Set(['22']))).toThrow()
})

test('una expresión incompleta no propone precio cero', () => {
  for (const text of ['original * ivaa', 'original *', '(original + iva', 'original + iva * ganancia de', 'original +']) {
    expect(preview('venta = ' + text).every(row => row.error && row.nextPrice === undefined)).toBe(true)
  }
})

test('el reconocimiento aproximado conserva sin iva', async () => {
  const results = await findSuggestions('actualziar precios: original sin iva + iva', true, new AbortController().signal)
  expect(results[0]?.query).toBe('precio de venta = original sin iva + iva')
})
