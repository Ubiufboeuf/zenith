import { ProductsTable } from './ProductsTable'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { API_URL } from '@/constants/envConstants'
import { structureProductByApiProduct } from '@/lib/api'
import { useMemo, useState } from 'preact/hooks'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { lakeSearch } from '@/lib/search/lake/products'
import { MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'

export async function getProducts (): Promise<ProductWithCodes[] | undefined> {
  let data
  try {
    const res = await fetch(`${API_URL}/products?limit=100&include=codes`)
    data = await res.json()
  } catch (err) {
    console.error('Error recuperando los productos:', err)
  }

  if (!data || data.success !== true) {
    return []
  }
  
  const products: ProductWithCodes[] = []

  for (const apiProduct of data.products) {
    const product = structureProductByApiProduct(apiProduct)
    if (!product) continue
    products.push(product)
  }

  console.log(products)

  if (products.length === 0) return []

  const sortedProducts = products.sort((a, b) => {
    const codeA = a.codes.find((c) => c?.isMain)?.code
    const codeB = b.codes.find((c) => c?.isMain)?.code

    if (!codeA || !codeB) return 0
    if (codeA > codeB) return 1
    if (codeA < codeB) return -1
    return 0
  })

  
  return sortedProducts
}

export function ProductsView () {
  const [searchQuery, setSearchQuery] = useState('')

  const { items: products, unfilteredItems, loading, error, load } = useFilteredList('products', structureProductByApiProduct)

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const codeA = a.codes.find((code) => code?.isMain)?.code ?? ''
      const codeB = b.codes.find((code) => code?.isMain)?.code ?? ''

      return codeA.localeCompare(codeB)
    })
  }, [products])

  const results = useMemo(() => {
    return searchQuery.trim()
      ? lakeSearch(sortedProducts, searchQuery)
      : null
  }, [sortedProducts, searchQuery])

  const categories = useMemo(() => {
    return [...new Set(
      unfilteredItems.map((product) => product.category).filter(Boolean)
    )].sort()
  }, [unfilteredItems])

  const brands = useMemo(() => {
    return [...new Set(
      unfilteredItems.map((product) => product.brand).filter(Boolean)
    )].sort()
  }, [unfilteredItems])

  return (
    <>
      <SearchSection
        id='search-products'
        placeholder='Busca por título, categoría, código...'
        onSearch={setSearchQuery}
        filterModal={MODALS.FILTER_PRODUCTS}
      />

      { error && <span class='text-sm text-error'>{error}</span> }

      <ProductsTable
        products={sortedProducts}
        query={searchQuery}
        results={results}
        loading={loading}
      />

      <FilterProductsModal
        onApply={load}
        categories={categories}
        brands={brands}
      />
    </>
  )
}
