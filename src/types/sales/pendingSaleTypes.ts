import type { SalePayload } from './saleTypes'

export interface PendingSale {
  requestId: string
  draftId: string
  createdAt: string
  payload: SalePayload
}
