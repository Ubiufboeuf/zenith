import { ProductsTable } from './ProductsTable'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { API_URL } from '@/constants/envConstants'
import { structureProductByApiProduct } from '@/lib/api'
import { useMemo, useState } from 'preact/hooks'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'

export async function getProducts (): Promise<ProductWithCodes[] | undefined> {
  const products: ProductWithCodes[] = []
  const cursors = new Set<string>()

  let cursor: string | null = null

  try {
    do {
      const params = new URLSearchParams({
        limit: '100',
        include: 'codes'
      })

      if (cursor) params.set('cursor', cursor)

      const res = await fetch(`${API_URL}/products?${params}`)
      const data = await res.json()

      if (!res.ok || data.success !== true || !Array.isArray(data.products)) {
        throw new Error(data.message ?? 'Error recuperando los productos')
      }

      for (const apiProduct of data.products) {
        const product = structureProductByApiProduct(apiProduct)

        if (product) products.push(product)
      }

      cursor = data.nextCursor ?? null

      if (cursor !== null) {
        if (typeof cursor !== 'string' || cursors.has(cursor)) {
          throw new Error('Cursor inválido o repetido')
        }

        cursors.add(cursor)
      }
    } while (cursor !== null)

    return products.sort((a, b) => {
      const codeA = a.codes.find((code) => code?.isMain)?.code ?? ''
      const codeB = b.codes.find((code) => code?.isMain)?.code ?? ''

      return codeA.localeCompare(codeB)
    })
  } catch (err) {
    console.error('Error recuperando los productos:', err)
    return undefined
  }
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

  const { results, searching } = useLakeSearch(sortedProducts, searchQuery, createProductSearch)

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
        searching={searching}
      />

      <FilterProductsModal
        onApply={load}
        categories={categories}
        brands={brands}
      />
    </>
  )
}
