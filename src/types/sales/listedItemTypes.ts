import type { ProductWithCodes } from '@/types/products/productTypes'
import type { SaleDetail } from '@/types/sales/saleTypes'

export interface ListedItem extends Omit<SaleDetail, 'saleId' | 'currency' | 'snapshot'> {
  product: ProductWithCodes
  pack?: { count: number, size: number }
  enabled: boolean
  discountType: '%'
}
