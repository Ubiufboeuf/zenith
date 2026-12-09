import type { ListedItem } from '@/components/sales/new/ListView'
import type { Currency, DiscountType } from '@/types/currencyTypes'
import type { DocumentType, Payment, SaleType } from './saleTypes'

export interface SaleDraftData {
  listedItems: ListedItem[]
  payments: Payment[]
  documentType?: DocumentType
  saleType?: SaleType
  currency?: Currency
  generalDiscount?: number
  generalDiscountType: DiscountType
}

export interface SaleDraft {
  draftId: string
  createdAt: string
  updatedAt: string
  data: SaleDraftData
}
