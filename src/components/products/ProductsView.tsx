import { ProductsTable } from './ProductsTable'
import { structureProductByApiProduct } from '@/lib/api'
import { useMemo, useState } from 'preact/hooks'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'
import { NewProduct } from './NewProduct'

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
      <div class='flex flex-wrap items-center gap-3'>
        <div class='flex-1 min-w-56'>
          <SearchSection
            id='search-products'
            placeholder='Busca por título, categoría, código...'
            onSearch={setSearchQuery}
            filterModal={MODALS.FILTER_PRODUCTS}
          />
        </div>
        <NewProduct />
      </div>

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
