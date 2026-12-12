import type { Currency } from './currencyTypes'
import type {
  DocumentType,
  PaymentStatus,
  SaleStatus,
  SaleType
} from './sales/saleTypes'

export interface NumberRange {
  min?: number
  max?: number
}

export interface PriceRange extends NumberRange {
  currency: Currency
}

export interface ProductFilters {
  salePrice?: PriceRange
  costPrice?: PriceRange
  saleCurrencies?: Currency[]
  costCurrencies?: Currency[]
  categories?: string[]
  brands?: string[]
  stock?: NumberRange
}

export type PaymentMethod =
  | 'CASH'
  | 'DEBIT_CARD'
  | 'CREDIT_CARD'
  | 'BANK_TRANSFER'

export interface SalesFilters {
  since?: string
  until?: string
  currencies?: Currency[]
  total?: PriceRange
  paymentMethods?: PaymentMethod[]
  statuses?: SaleStatus[]
  paymentStatuses?: PaymentStatus[]
  documentTypes?: DocumentType[]
  saleTypes?: SaleType[]
}

export type ListFilters = ProductFilters | SalesFilters
