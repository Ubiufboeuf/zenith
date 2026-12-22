import { structureProductByApiProduct } from '@/lib/api'
import { link } from '@/models/link'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { useFilteredList } from '@/hooks/useFilteredList'
import { useCatalogSearch } from '@/hooks/useCatalogSearch'


export interface ProductsViewProps {
  onAdd?: (code: string, productId: string) => void
  disabled?: boolean
}

export function useProductsView ({ onAdd }: ProductsViewProps = {}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [exact, setExact] = useState(false)
  const [scanning, setScanning] = useState(false)

  const { items: products, unfilteredItems, loading, error, load, filterKey } = useFilteredList('products', structureProductByApiProduct)

  const { sortedProducts, results, searching } = useCatalogSearch(products, exact ? '' : searchQuery)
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


  return {
    searchQuery, exact, scanning, setScanning, products, loading, error, load, filterKey, sortedProducts,
    results, searching, findCode, searchCode, categories, brands,
    search: (value: string) => { setExact(false); setSearchQuery(value) }
  }
}
