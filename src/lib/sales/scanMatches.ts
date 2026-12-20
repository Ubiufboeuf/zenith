import type { ProductWithCodes } from '@/types/products/productTypes'

export function scanMatches (products: ProductWithCodes[], code: string) {
  const value = code.trim()
  if (!value) return []
  return products.filter(p => p.codes.some(c => c?.code === value)).map(p => ({
    id: p.id,
    title: p.title.slice(0, 512),
    subtitle: p.subtitle.slice(0, 512),
    brand: p.brand.slice(0, 128),
    mainCode: p.codes.find(c => c?.isMain)?.code ?? '',
    salePrice: p.salePrice,
    saleCurrency: p.saleCurrency,
    stock: p.stock
  }))
}

export type ScanMatch = ReturnType<typeof scanMatches>[number]
