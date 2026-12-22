import type { ProductWithCodes } from '@/types/products/productTypes'
import type { NumberRange, PriceRange, ProductFilters, SalesFilters } from '@/types/filtersTypes'
import type { Currency } from '@/types/currencyTypes'
import type { SyncedSale } from './protocol'
import { getExchangeRate } from '@/lib/currencies'

const matches = <T>(value: T, allowed?: T[]) => allowed === undefined || allowed.includes(value)

function range (value: number, filter?: NumberRange) {
  return !filter || ((filter.min === undefined || value >= filter.min) && (filter.max === undefined || value <= filter.max))
}

// Compare integer minor units in UYU without rounding the converted amount.
// Mirrors Aegis' inclusive ceil/floor bounds (including subcentavo ranges).
function price (value: number, currency: Currency, filter?: PriceRange) {
  if (!filter) return true
  const rate = BigInt(Math.round(getExchangeRate(currency)! * 100))
  const target = BigInt(Math.round(getExchangeRate(filter.currency)! * 100))
  const scaled = BigInt(value) * rate
  return (filter.min === undefined || scaled >= BigInt(filter.min) * target) &&
    (filter.max === undefined || scaled <= BigInt(filter.max) * target)
}

export function filterProducts (items: ProductWithCodes[], f: ProductFilters) {
  return items.filter(p =>
    matches(p.category, f.categories) && matches(p.brand, f.brands) &&
    matches(p.saleCurrency, f.saleCurrencies) && matches(p.costCurrency, f.costCurrencies) &&
    range(p.stock, f.stock) && price(p.salePrice, p.saleCurrency, f.salePrice) &&
    price(p.costPrice, p.costCurrency, f.costPrice))
}

export function filterSales (items: SyncedSale[], f: SalesFilters) {
  return items.filter(s =>
    (f.since === undefined || s.createdAt >= f.since) &&
    (f.until === undefined || s.createdAt < f.until) &&
    matches(s.currency, f.currencies) && matches(s.status, f.statuses) &&
    matches(s.paymentStatus, f.paymentStatuses) && matches(s.documentType, f.documentTypes) &&
    matches(s.saleType, f.saleTypes) && price(s.total, s.currency, f.total) &&
    (f.paymentMethods === undefined || s.paymentMethods.some(method => f.paymentMethods!.includes(method))))
}
