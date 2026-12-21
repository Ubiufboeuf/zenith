import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { toMinorUnits } from '@/utils/currencies'
import type { NumberRange, PriceRange, ProductFilters, SalesFilters } from '@/types/filtersTypes'
import { DOCUMENT_TYPE, PAYMENT_STATUS, SALE_STATUS, SALE_TYPE } from '@/constants/saleConstants'
import { PAYMENT_METHODS } from '@/constants/filterConstants'

function readNumber (data: FormData, name: string) {
  const value = data.get(name)

  if (typeof value !== 'string' || !value.trim()) return

  const number = Number(value)

  if (!Number.isFinite(number)) {
    throw new Error('Importe inválido')
  }

  return number
}

function readRange (
  data: FormData,
  name: string,
  monetary = false
): NumberRange | undefined {
  let min = readNumber(data, `${name}-min`)
  let max = readNumber(data, `${name}-max`)

  if (min === undefined && max === undefined) return

  if (min !== undefined && max !== undefined && min > max) {
    throw new Error('El mínimo no puede superar al máximo')
  }

  if (monetary) {
    if (min !== undefined) min = toMinorUnits(min)
    if (max !== undefined) max = toMinorUnits(max)
  }

  return { min, max }
}

function readPrice (data: FormData, name: string): PriceRange | undefined {
  const range = readRange(data, name, true)

  if (!range) return

  const currency = CURRENCIES.find(
    (currency) => currency === data.get(`${name}-currency`)
  ) ?? DEFAULT_CURRENCY

  return { ...range, currency }
}

function readChoices<T extends string> (
  data: FormData,
  name: string,
  options: readonly T[]
): T[] | undefined {
  const values = data.getAll(name)
  const selected = options.filter((value) => values.includes(value))

  return selected.length === options.length
    ? undefined
    : selected
}

function readDate (data: FormData, name: string, exclusive = false) {
  const value = data.get(name)

  if (typeof value !== 'string' || !value) return

  const date = new Date(`${value}T00:00:00`)

  if (exclusive) date.setDate(date.getDate() + 1)

  return date.toISOString()
}

export function readProductFilters (data: FormData): ProductFilters {
  return {
    salePrice: readPrice(data, 'salePrice'),
    costPrice: readPrice(data, 'costPrice'),
    saleCurrencies: readChoices(data, 'saleCurrencies', CURRENCIES),
    costCurrencies: readChoices(data, 'costCurrencies', CURRENCIES),
    stock: readRange(data, 'stock')
  }
}

export function readSalesFilters (data: FormData): SalesFilters {
  const since = readDate(data, 'since')
  const until = readDate(data, 'until', true)

  if (since && until && since >= until) {
    throw new Error('El rango de fechas no es válido')
  }

  return {
    since,
    until,
    total: readPrice(data, 'total'),
    currencies: readChoices(data, 'currencies', CURRENCIES),
    paymentMethods: readChoices(data, 'paymentMethods', PAYMENT_METHODS),
    statuses: readChoices(data, 'statuses', Object.values(SALE_STATUS)),
    paymentStatuses: readChoices(data, 'paymentStatuses', Object.values(PAYMENT_STATUS)),
    documentTypes: readChoices(data, 'documentTypes', Object.values(DOCUMENT_TYPE)),
    saleTypes: readChoices(data, 'saleTypes', Object.values(SALE_TYPE))
  }
}
