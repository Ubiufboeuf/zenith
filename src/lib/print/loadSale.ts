import { API_URL } from '@/constants/envConstants'
import type { SaleFull } from '@/types/sales/saleTypes'
import { validateSale } from './sale'

export async function loadSale (id: string, signal?: AbortSignal): Promise<SaleFull> {
  const response = await fetch(`${API_URL}/sales/${encodeURIComponent(id)}?include=all`, { cache: 'no-store', signal })
  if (!response.ok) throw new Error('No se pudo consultar la venta.')
  const result = await response.json()
  if (!result.success) throw new Error('Venta no disponible.')
  validateSale(result.sale, id)
  return result.sale
}

