import { describe, expect, test } from 'bun:test'
import { applySalePrices, previewSalePrices } from '../../src/lib/sales/priceFormula'

const lines = [
  { id: 'a', unitPriceAtMoment: 12000, enabled: true, quantity: 3, discount: 10, ivaRate: 22, product: { costPrice: 10000, salePrice: 15000, costCurrency: 'USD' as const, saleCurrency: 'USD' as const } },
  { id: 'b', unitPriceAtMoment: 7000, enabled: false, quantity: 1, discount: 0, ivaRate: 10, product: { costPrice: 404600, salePrice: 8000, costCurrency: 'UYU' as const, saleCurrency: 'USD' as const } }
]
const convert = (amount: number, from: string, to: string) => from === to ? amount : amount / 40.46
const preview = () => previewSalePrices(lines, 'compra * 1.22 * 1.3', (_, vars) => String(vars.compra * 1.22 * 1.3), convert)

describe('Precios de la venta actual', () => {
  test('evalúa el costo en la moneda de cada línea', () => {
    expect(preview().map(row => row.nextPrice)).toEqual([15860, 15860])
  })
  test('venta es el precio unitario actual y no el del catálogo', () => {
    const rows = previewSalePrices(lines, 'venta * 1.1', (_, vars) => String(vars.venta * 1.1), convert)
    expect(rows.map(row => row.nextPrice)).toEqual([13200, 7700])
  })
  test('aplica solo a las líneas elegidas sin modificar el producto ni otros campos', () => {
    const result = applySalePrices(lines, preview(), new Set(['a']))
    expect(result[0]).toEqual({ ...lines[0], unitPriceAtMoment: 15860 })
    expect(result[0].product).toBe(lines[0].product)
    expect(result[1]).toBe(lines[1])
    expect(lines[0].unitPriceAtMoment).toBe(12000)
    expect(lines[0].product.salePrice).toBe(15000)
  })
  test('permite elegir explícitamente una línea deshabilitada sin habilitarla', () => {
    const result = applySalePrices(lines, preview(), new Set(['b']))
    expect(result[1].enabled).toBe(false)
    expect(result[1].unitPriceAtMoment).toBe(15860)
  })
  test('redondea a centavos', () => {
    expect(previewSalePrices(lines, '1.005', () => '1.005', convert)[0].nextPrice).toBe(101)
  })
  test('rechaza resultados negativos, no finitos y fuera de rango', () => {
    for (const value of ['-1', 'Infinity', 'NaN', '', '1e30']) {
      expect(Boolean(previewSalePrices(lines, value, () => value, convert)[0].error)).toBe(true)
    }
  })
  test('una vista previa obsoleta no se aplica', () => {
    let rejected = false
    try { applySalePrices([{ ...lines[0], unitPriceAtMoment: 123 }, lines[1]], preview(), new Set(['a', 'b'])) } catch { rejected = true }
    expect(rejected).toBe(true)
    expect(lines[1].unitPriceAtMoment).toBe(7000)
  })
})
