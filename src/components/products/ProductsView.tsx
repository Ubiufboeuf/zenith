import { LensButton } from './LensButton'
import { ProductsTable } from './ProductsTable'
import { structureProductByApiProduct } from '@/lib/api'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { link } from '@/models/link'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { MODALS } from '@/stores/modalStore'
import { FilterProductsModal } from './FilterProductsModal'
import { NewProduct } from './NewProduct'

interface Props {
  onAdd?: (code: string) => void
  disabled?: boolean
}

export function ProductsView ({ onAdd, disabled }: Props = {}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [exact, setExact] = useState(false)
  const [scanning, setScanning] = useState(false)

  const { items: products, unfilteredItems, loading, error, load } = useFilteredList('products', structureProductByApiProduct)

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const codeA = a.codes.find((code) => code?.isMain)?.code ?? ''
      const codeB = b.codes.find((code) => code?.isMain)?.code ?? ''

      return codeA.localeCompare(codeB)
    })
  }, [products])

  const { results, searching } = useLakeSearch(sortedProducts, exact ? '' : searchQuery, createProductSearch)
  const findCode = (code: string) => sortedProducts.filter(product => product.codes.some(entry => entry?.code === code))

  function searchCode (code: string) {
    setScanning(false)
    setSearchQuery(code.trim())
    setExact(!!code.trim())
  }

  useEffect(() => {
    if (onAdd) return
    return link.handleActions(request => {
      if (request.event !== 'catalog:scan') throw new Error('Solo se puede buscar en Productos.')
      if (loading) throw new Error('Cargando productos. Volvé a escanear.')
      if (error) throw new Error(error)
      const { code } = request.data
      if (scanning) throw new Error('El anfitrión está usando su cámara.')
      searchCode(code)
      const matches = findCode(code)
      if (!matches.length) {
        const hidden = unfilteredItems.some(p => p.codes.some(entry => entry?.code === code))
        throw new Error(hidden ? 'Producto fuera de los filtros actuales.' : 'Sin coincidencias para ' + code)
      }
      return (code + ' · ' + matches.map(product => product.title).join(', ')).slice(0, 512)
    })
  }, [onAdd, loading, error, scanning, sortedProducts, unfilteredItems])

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
            class='[&_.input]:h-10!'
            placeholder='Busca por título, categoría, código...'
            value={searchQuery}
            onSearch={value => { setExact(false); setSearchQuery(value) }}
            onScan={() => setScanning(true)}
            filterModal={MODALS.FILTER_PRODUCTS}
          />
        </div>
        <LensButton products={unfilteredItems} onAdd={onAdd} disabled={loading || !!error || disabled || scanning} />
        {!onAdd && <NewProduct />}
      </div>

      {scanning && <BarcodeScanner onScan={searchCode} onClose={() => setScanning(false)} />}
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
