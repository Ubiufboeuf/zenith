import { ProductsTable } from './ProductsTable'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'
import { NewProduct } from './NewProduct'

import { useProductsView, type ProductsViewProps } from '@/hooks/products/useProductsView'

export function ProductsView (props: ProductsViewProps = {}) {
  const { onAdd, disabled } = props
  const { searchQuery, exact, scanning, setScanning, products, loading, error, load, sortedProducts, results, searching, findCode, searchCode, categories, brands, search } = useProductsView(props)

  return (
    <>
      <div class='flex flex-wrap items-center gap-3'>
        <div class='flex-1 min-w-56'>
          <SearchSection
            id='search-products'
            class='[&_.input]:h-10!'
            placeholder='Busca por título, categoría, código...'
            value={searchQuery}
            onSearch={search}
            onScan={() => setScanning(true)}
            filterModal={MODALS.FILTER_PRODUCTS}
          />
        </div>
        {!onAdd && <NewProduct />}
      </div>

      {scanning && <BarcodeScanner lens={{ products, onAdd, disabled }} onScan={searchCode} onClose={() => setScanning(false)} />}
      { error && <span class='text-sm text-error'>{error}</span> }

      <ProductsTable
        onAdd={onAdd}
        disabled={disabled}
        products={sortedProducts}
        query={searchQuery}
        results={exact ? findCode(searchQuery) : results}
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
