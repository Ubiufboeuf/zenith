import { sync } from '@/lib/sync'
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks'
import { usePagination } from '@/hooks/usePagination'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { v4 } from 'uuid'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { getProducts } from '@/lib/api'
import { DEFAULT_DISCOUNT_TYPE } from '@/constants/currencyConstants'
import { useMobileStore } from '@/stores/mobileStore'
import { registerSaleProductAction } from '@/lib/thunder/saleContext'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'

export function useSaleList () {
  const products = useNewSaleStore((state) => state.products)
  const checkout = useNewSaleStore(state => state.isCheckoutModalOpen)
  const setProducts = useNewSaleStore((state) => state.setProducts)
  const listedItems = useNewSaleStore((state) => state.listedItems)

  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [codeQuery, setCodeQuery] = useState('')

  const filteredProducts = useMemo(() => {
    const code = codeQuery.trim().toLowerCase()

    if (!code) return products

    return products.filter((product) => product.codes.some((entry) => entry?.code.toLowerCase().includes(code)))
  }, [products, codeQuery])

  const { results, searching } = useLakeSearch(filteredProducts, query, createProductSearch)
  const pagination = usePagination(results, JSON.stringify([query, codeQuery]))

  const isMobile = useMobileStore((state) => state.isMobile)

  function whenToFocus () {
    return !useNewSaleStore.getState().isCheckoutModalOpen
  }

  const handleAddProduct = useCallback((id: string) => {
    const { products, listedItems, setListedItems, isCheckoutModalOpen } = useNewSaleStore.getState()
    if (isCheckoutModalOpen) return false

    const product = products.find((p) => p.id === id)

    if (!product) return false

    const existing = listedItems.find(
      (li) => li.product.id === id
    )

    if (existing) {
      setListedItems(
        listedItems.map((item) => (
          item.id === existing.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ))
      )
    } else {
      setListedItems([
        ...listedItems,
        {
          id: v4(),
          productId: id,
          discount: 0,
          discountType: DEFAULT_DISCOUNT_TYPE,
          ivaRate: 22,
          product,
          quantity: 1,
          unitPriceAtMoment: product.salePrice,
          enabled: true
        }
      ])
    }

    setPage(1)
    return true
  }, [])

  useEffect(() => registerSaleProductAction(handleAddProduct), [handleAddProduct])

  useEffect(() => {
    let controller: AbortController | undefined

    async function refresh () {
      controller?.abort()

      const request = new AbortController()
      controller = request

      const products = await getProducts(request.signal)

      if (!request.signal.aborted && products) {
        setProducts(products)
      }
    }

    function restore (event: PageTransitionEvent) {
      if (event.persisted) void refresh()
    }

    const unsubscribe = subscribeToProductCatalogChanges(refresh)
    const unsubscribeSync = sync.subscribeChanges(resource => { if (resource === 'products') void refresh() })

    window.addEventListener('pageshow', restore)

    void refresh()

    return () => {
      controller?.abort()
      unsubscribe()
      unsubscribeSync()
      window.removeEventListener('pageshow', restore)
    }
  }, [setProducts])
  

  return { products, checkout, listedItems, page, setPage, query, setQuery, codeQuery, setCodeQuery, results, searching, pagination, isMobile, whenToFocus, handleAddProduct }
}

export type SaleListController = ReturnType<typeof useSaleList>
