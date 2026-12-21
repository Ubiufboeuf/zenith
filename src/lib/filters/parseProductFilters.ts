import { toMinorUnits } from '@/utils/currencies'
import type { NumberRange, PriceRange } from '@/types/filtersTypes'
import type { RangeDraft, PriceDraft } from './productFilterDraft'

function parseBound (value: string, monetary: boolean) {
  if (!value.trim()) return undefined

  const number = Number(value)

  if (!Number.isFinite(number)) {
    throw new Error('Valor numérico inválido')
  }

  if (!monetary) return number

  if (number < 0) {
    throw new Error('El precio no puede ser negativo')
  }

  const amount = toMinorUnits(number)

  if (!Number.isSafeInteger(amount)) {
    throw new Error('Importe fuera del rango permitido')
  }

  return amount
}

export function parseRange (
  value: RangeDraft,
  monetary = false
): NumberRange | undefined {
  const min = parseBound(value.min, monetary)
  const max = parseBound(value.max, monetary)

  if (min === undefined && max === undefined) return

  if (min !== undefined && max !== undefined && min > max) {
    throw new Error('El mínimo no puede superar al máximo')
  }

  return { min, max }
}

export function parsePrice (value: PriceDraft): PriceRange | undefined {
  const range = parseRange(value, true)

  if (!range) return

  return {
    ...range,
    currency: value.currency
  }
}
