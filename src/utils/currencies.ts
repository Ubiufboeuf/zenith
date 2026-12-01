import type { Currency } from '@/types/currencyTypes'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'

interface FormatOptions {
  currencyInDisplay: Currency
  locale?: string
  maxDigits?: number
  minDigits?: number
  digits?: number
}

export function toMinorUnits (amount: number): number {
  return Math.round(amount * 100)
}

export function fromMinorUnits (amount: number): number {
  return amount / 100
}

export function formatCurrency (amount: number, options?: FormatOptions | Currency): string {
  const config = typeof options === 'string'
    ? { currencyInDisplay: options }
    : options

  const currency = config?.currencyInDisplay ?? DEFAULT_CURRENCY
  const locale = config?.locale ?? 'es-UY'

  const minDigits = config?.digits ?? config?.minDigits ?? 2
  const maxDigits = config?.digits ?? config?.maxDigits ?? 2

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits
  }).format(fromMinorUnits(amount))
}
