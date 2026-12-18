import { API_URL } from '@/constants/envConstants'
import { useSaleStore } from '@/stores/salesStore'
import type { SaleDetail, SaleFull } from '@/types/sales/saleTypes'
import { useEffect } from 'preact/hooks'

interface Props {
  id: string
}

export async function getSale (id: string): Promise<SaleFull | undefined> {
  let data: { success: boolean; sale: SaleFull } | undefined
  try {
    const res = await fetch(`${API_URL}/sales/${id}?include=all`)
    data = await res.json()
  } catch (err) {
    console.error('Error recuperando los productos de la venta:', err)
  }

  if (!data || data.success !== true) {
    throw new Error('Error recuperando los productos de la venta')
  }

  const sale = data.sale
  return sale
}

function getSaleDetails (sale: SaleFull | undefined) {
  if (!sale) return []
  
  const details: SaleDetail[] = []

  for (const apiProduct of sale.details) {
    details.push(apiProduct)
  }

  if (details.length === 0) return []

  const sortedProducts = details.sort((a, b) => {
    const codeA = a.snapshot.codes.find((c) => c?.isMain)?.code
    const codeB = b.snapshot.codes.find((c) => c?.isMain)?.code

    if (!codeA || !codeB) return 0
    if (codeA > codeB) return 1
    if (codeA < codeB) return -1
    return 0
  })

  
  return sortedProducts
}

export function LoadSale ({ id }: Props) {
  const setSaleDetails = useSaleStore((state) => state.setSaleDetails)
  const setSale = useSaleStore((state) => state.setSale)

  async function loadSale () {
    const sale = await getSale(id)
    setSale(sale ?? null)

    const products = getSaleDetails(sale)
    if (!products || products.length === 0) return

    setSaleDetails(products)
  }
  
  useEffect(() => {
    loadSale()
  }, [])

  return ''
}
