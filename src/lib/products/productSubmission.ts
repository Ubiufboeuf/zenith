import { createProduct, type ProductCreationResult } from '@/lib/api'
import { completePendingProduct, deletePendingProduct } from './pendingProducts'
import type { PendingProduct } from '@/types/products/pendingProductTypes'

export async function submitPendingProduct (pending: PendingProduct, retry = false): Promise<ProductCreationResult> {
  const result = await createProduct(pending.payload)

  try {
    if (result.status === 'created') {
      await completePendingProduct(pending.id)
    } else if (!retry && result.status === 'rejected') {
      await deletePendingProduct(pending.id)
    }
  } catch {
    return {
      status: 'unknown',
      message: 'No se pudo finalizar la operación en el almacenamiento local'
    }
  }

  return result
}
