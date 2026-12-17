import type { ProductDraft, ProductCreationPayload } from '@/lib/products/productDraft'

export interface PendingProduct {
  id: string
  createdAt: string
  draft: ProductDraft
  payload: ProductCreationPayload
  sendImages?: boolean
}
