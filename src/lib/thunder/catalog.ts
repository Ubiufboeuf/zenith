import { canAddSaleProduct } from './saleContext'
import { getProducts } from '@/lib/api'
import { createProductSearch } from '@/lib/search/lake/products'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ProductWithCodes } from '@/types/products/productTypes'
import type { ProductResult } from './types'

// Un índice por catálogo durante la sesión del diálogo. No se consulta Aegis
// para cálculos ni fórmulas; en una venta se reutiliza el catálogo ya cargado.
export function createThunderCatalog () {
  let indexedProducts: ProductWithCodes[] | undefined
  let search: ReturnType<typeof createProductSearch> | undefined
  let fetchedProducts: ProductWithCodes[] | undefined

  function reset () {
    indexedProducts = undefined
    search = undefined
    fetchedProducts = undefined
  }

  async function query (text: string, signal: AbortSignal): Promise<ProductResult[]> {
    const saleProducts = useNewSaleStore.getState().products
    const localProducts = canAddSaleProduct() && saleProducts.length > 0
      ? saleProducts
      : undefined

    let products = localProducts ?? fetchedProducts
    if (!products) {
      products = await getProducts(signal)
      if (signal.aborted) return []
      if (!products) throw new Error('No se pudo recuperar el catálogo')
      fetchedProducts = products
    }

    if (signal.aborted) return []
    if (indexedProducts !== products || !search) {
      search = createProductSearch(products)
      indexedProducts = products
    }

    const results = await search(text)
    if (signal.aborted) return []

    return results.slice(0, 8).map((product) => ({
      kind: 'product', id: `product:${product.id}`, product
    }))
  }

  return { query, reset }
}
