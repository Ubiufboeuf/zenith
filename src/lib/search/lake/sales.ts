import { createLake } from '@mangufaf/lake'
import type { Sale } from '@/types/sales/saleTypes'
import { getPaymentStatusLabel, getSaleDocumentLabel, getSaleStatusLabel } from '@/utils/labels'

export function createSaleSearch (sales: Sale[]) {
  const salesById = new Map(sales.map((sale) => [sale.id, sale]))

  const documents = sales.map((sale) => ({
    id: sale.id,
    title: '',
    documentNumber: sale.documentNumber ?? '',
    documentType: getSaleDocumentLabel(sale.documentType, sale.saleType) ?? '',
    status: getSaleStatusLabel(sale.status) ?? '',
    paymentStatus: getPaymentStatusLabel(sale.paymentStatus) ?? '',
    total: sale.total,
    subtotal: sale.subtotal,
    currency: sale.currency
  }))

  const lake = createLake({
    indexed: [{ origin: 'sales', items: documents }],
    fields: ['id', 'documentNumber', 'documentType', 'status', 'paymentStatus', 'total', 'subtotal', 'currency'],
    weights: {
      id: 15,
      title: 0,
      documentNumber: 15,
      documentType: 10,
      status: 5,
      paymentStatus: 5,
      total: 3,
      subtotal: 2,
      currency: 3
    }
  })

  return async (query: string): Promise<Sale[]> => {
    if (!query.trim()) return sales
    if (!lake) return []

    const results = await lake.query(query.trim())

    return results.flatMap(({ item }) => {
      const sale = salesById.get(item.id)
      return sale ? [sale] : []
    })
  }
}
