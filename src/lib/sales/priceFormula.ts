import { compilePriceExpression } from '../thunder/priceExpression'
import type { Currency } from '../../types/currencyTypes'

interface SalePriceLine {
  id: string
  unitPriceAtMoment: number
  enabled: boolean
  ivaRate: number
  product: {
    salePrice: number
    costPrice: number
    costCurrency: Currency
    saleCurrency: Currency
  }
}

export interface SalePricePreview {
  id: string
  previousPrice: number
  original: number
  ivaRate: number
  nextPrice?: number
  error?: string
}

export function previewSalePrices (
  lines: SalePriceLine[],
  expression: string,
  calculate: (expression: string, variables: Record<string, number>) => string,
  convert: (amount: number, from: Currency, to: Currency) => number
): SalePricePreview[] {
  let formula: string
  try {
    formula = compilePriceExpression(expression)
  } catch (error) {
    return lines.map(line => ({
      id: line.id, previousPrice: line.unitPriceAtMoment, original: line.product.salePrice,
      ivaRate: line.ivaRate, error: error instanceof Error ? error.message : 'Revisa la fórmula'
    }))
  }

  return lines.map((line) => {
    const { id, unitPriceAtMoment: previousPrice, product } = line
    const source = { id, previousPrice, original: product.salePrice, ivaRate: line.ivaRate }
    try {
      if (![0, 10, 22].includes(line.ivaRate)) throw new Error('IVA inválido')
      if (![previousPrice, product.costPrice, product.salePrice].every(price => Number.isSafeInteger(price) && price >= 0)) {
        throw new Error('Precio de origen inválido')
      }
      const compra = convert(product.costPrice / 100, product.costCurrency, product.saleCurrency)
      const result = calculate(formula, { compra, venta: previousPrice / 100, original: product.salePrice / 100, iva: 1 + line.ivaRate / 100 })
      const value = Number(result)
      if (!result.trim() || !Number.isFinite(value) || value < 0) throw new Error('Precio inválido')
      const [mantissa, exponent = '0'] = value.toString().split('e')
      const nextPrice = Math.round(Number(`${mantissa}e${Number(exponent) + 2}`))
      if (!Number.isSafeInteger(nextPrice)) throw new Error('Precio fuera de rango')
      return { ...source, nextPrice }
    } catch {
      return { ...source, error: 'No se pudo calcular un precio válido' }
    }
  })
}

// No altera el producto, las cantidades, la selección ni los descuentos.
export function applySalePrices<T extends SalePriceLine> (
  lines: T[], previews: SalePricePreview[], selected: ReadonlySet<string>
): T[] {
  const changes = new Map(previews.filter(row => selected.has(row.id)).map(row => [row.id, row]))
  if (changes.size !== selected.size) throw new Error('La selección cambió')
  for (const row of changes.values()) {
    const line = lines.find(item => item.id === row.id)
    if (!line || line.ivaRate !== row.ivaRate || line.product.salePrice !== row.original || line.unitPriceAtMoment !== row.previousPrice || row.nextPrice === undefined || row.error || !Number.isSafeInteger(row.nextPrice) || row.nextPrice < 0) {
      throw new Error('La vista previa ya no es válida')
    }
  }
  return lines.map(line => {
    const change = changes.get(line.id)
    if (!change || change.nextPrice === undefined || change.nextPrice === line.unitPriceAtMoment) return line
    return { ...line, unitPriceAtMoment: change.nextPrice }
  })
}
