import type { Currency } from '../../types/currencyTypes'

interface SalePriceLine {
  id: string
  unitPriceAtMoment: number
  enabled: boolean
  product: {
    costPrice: number
    costCurrency: Currency
    saleCurrency: Currency
  }
}

export interface SalePricePreview {
  id: string
  previousPrice: number
  nextPrice?: number
  error?: string
}

export function previewSalePrices (
  lines: SalePriceLine[],
  expression: string,
  calculate: (expression: string, variables: Record<string, number>) => string,
  convert: (amount: number, from: Currency, to: Currency) => number
): SalePricePreview[] {
  return lines.map((line) => {
    const { id, unitPriceAtMoment: previousPrice, product } = line
    try {
      if (!expression.trim()) throw new Error('Escribe una fórmula')
      if (![previousPrice, product.costPrice].every(price => Number.isSafeInteger(price) && price >= 0)) {
        throw new Error('Precio de origen inválido')
      }
      const compra = convert(product.costPrice / 100, product.costCurrency, product.saleCurrency)
      const result = calculate(expression, { compra, venta: previousPrice / 100 })
      const value = Number(result)
      if (!result.trim() || !Number.isFinite(value) || value < 0) throw new Error('Precio inválido')
      const [mantissa, exponent = '0'] = value.toString().split('e')
      const nextPrice = Math.round(Number(`${mantissa}e${Number(exponent) + 2}`))
      if (!Number.isSafeInteger(nextPrice)) throw new Error('Precio fuera de rango')
      return { id, previousPrice, nextPrice }
    } catch {
      return { id, previousPrice, error: 'No se pudo calcular un precio válido' }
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
    if (!line || line.unitPriceAtMoment !== row.previousPrice || row.nextPrice === undefined || row.error || !Number.isSafeInteger(row.nextPrice) || row.nextPrice < 0) {
      throw new Error('La vista previa ya no es válida')
    }
  }
  return lines.map(line => {
    const change = changes.get(line.id)
    if (!change || change.nextPrice === undefined || change.nextPrice === line.unitPriceAtMoment) return line
    return { ...line, unitPriceAtMoment: change.nextPrice }
  })
}
