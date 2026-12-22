import { usePackageFeed } from '@/stores/packagesStore'
import { ProductsTable } from './ProductsTable'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { closeModal, MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'
import { NewProduct } from './NewProduct'

import { useProductsView, type ProductsViewProps } from '@/hooks/products/useProductsView'
import { CameraModal } from '../ui/camera/CameraModal'

export function ProductsView (props: ProductsViewProps = {}) {
  usePackageFeed()
  const { onAdd, disabled } = props
  const { searchQuery, exact, setScanning, products, loading, error, load, filterKey, sortedProducts, results, searching, findCode, searchCode, categories, brands, search } = useProductsView(props)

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
            cameraModal={MODALS.CAMERA_PRODUCTS}
            filterModal={MODALS.FILTER_PRODUCTS}
          />
        </div>
        {!onAdd && <NewProduct />}
      </div>

      { error && <span class='text-sm text-error'>{error}</span> }

      <ProductsTable
        onAdd={onAdd}
        disabled={disabled}
        products={sortedProducts}
        query={searchQuery}
        resetKey={JSON.stringify([searchQuery, exact, filterKey])}
        results={exact ? findCode(searchQuery) : results}
        loading={loading}
        searching={searching}
      />

      <CameraModal
        modal={MODALS.CAMERA_PRODUCTS}
        lens={{ products, onAdd, disabled }}
        onOpen={() => setScanning(true)}
        onClose={() => setScanning(false)}
        onScan={code => {
          searchCode(code)
          closeModal(MODALS.CAMERA_PRODUCTS)
        }}
      />

      <FilterProductsModal
        onApply={load}
        categories={categories}
        brands={brands}
      />
    </>
  )
}
