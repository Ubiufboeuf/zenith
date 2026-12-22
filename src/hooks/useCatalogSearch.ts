import { useMemo } from 'preact/hooks'
import { createProductSearch } from '@/lib/search/lake/products'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { useLakeSearch } from './useLakeSearch'

function mainCode (product: ProductWithCodes) {
  return product.codes.find(code => code?.isMain)?.code ?? ''
}

export function useCatalogSearch (products: ProductWithCodes[], query: string) {
  const sortedProducts = useMemo(() => [...products].sort((a, b) =>
    mainCode(a).localeCompare(mainCode(b)) || a.id.localeCompare(b.id)
  ), [products])
  const { results, searching } = useLakeSearch(sortedProducts, query, createProductSearch)
  return { sortedProducts, results, searching }
}
