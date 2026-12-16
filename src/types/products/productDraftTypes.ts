import type { ProductDraft } from '@/lib/products/productDraft'

export interface SavedProductDraft {
  id: string
  createdAt: string
  updatedAt: string
  data: ProductDraft
}
