import { calc } from '@mangufaf/zalk'
import type { ListedItem } from '@/components/sales/new/ListView'
import { convertToCurrency } from '@/lib/currencies'
import { applySalePrices, previewSalePrices } from '@/lib/sales/priceFormula'
import { applyLineFormula, previewLineFormula } from '@/lib/sales/lineFormula'
import { normalizeSaleExpression, type SaleCommand } from './commands'

export function planSaleCommand (lines: ListedItem[], command: SaleCommand) {
  const expression = normalizeSaleExpression(command.expression)
  if (command.kind === 'price-formula') {
    const previews = previewSalePrices(lines, expression, (text, vars) => calc(text, vars), convertToCurrency)
    return {
      field: 'price' as const,
      rows: previews.map(row => ({ id: row.id, previous: row.previousPrice, next: row.nextPrice, error: row.error })),
      apply: (selection: ReadonlySet<string>) => applySalePrices(lines, previews, selection)
    }
  }
  const previews = previewLineFormula(lines, command.field, expression, (text, vars) => calc(text, vars))
  return {
    field: command.field,
    rows: previews,
    apply: (selection: ReadonlySet<string>) => applyLineFormula(lines, command.field, previews, selection)
  }
}
