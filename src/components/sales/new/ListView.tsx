/* eslint-disable @typescript-eslint/no-explicit-any */
import { LensButton } from '@/components/products/LensButton'
import { Table } from '@/components/ui/table/Table'
import type { ProductWithCodes } from '@/types/products/productTypes'
import type { TableColumn } from '@/types/ui/tableTypes'
import { formatCurrency } from '@/utils/currencies'
import { useCallback, useEffect, useMemo, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconList, IconPlus, IconSearch } from '@/components/ui/Icons'
import { SearchBar } from '@/components/ui/search/simple/SearchBar'
import { Keybinds } from '@/components/ui/Keybinds'
import { Pagination } from '@/components/ui/search/Pagination'
import { usePagination } from '@/hooks/usePagination'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import type { SaleDetail } from '@/types/sales/saleTypes'
import { v4 } from 'uuid'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { UnitPrice } from './list/UnitPrice'
import { IvaRate } from './list/IvaRate'
import { Discount } from './list/Discount'
import { LineTotal } from './list/LineTotal'
import { ToggleItem } from './list/ToggleItem'
import { Quantity } from './list/Quantity'
import { ProductInfo } from './list/ProductInfo'
import { DeleteProduct } from './list/DeleteProduct'
import { getProducts } from '@/lib/api'
import { DEFAULT_DISCOUNT_TYPE } from '@/constants/currencyConstants'
import { useMobileStore } from '@/stores/mobileStore'
import { MobileListView } from '@/components/responsive/MobileListView'
import { registerSaleProductAction } from '@/lib/thunder/saleContext'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'

export interface ListedItem extends Omit<SaleDetail, 'saleId' | 'currency' | 'snapshot'> {
  product: ProductWithCodes
  enabled: boolean
  discountType: '%'
}

const columns: TableColumn<ListedItem>[] = [
  { key: 'delete', header: '', width: '64px', align: 'center', class: 'p-0!', render: (item) => <DeleteProduct {...item} /> },
  { key: 'product', header: 'Producto', width: 'minmax(240px, 1fr)', class: 'pl-0!', headerClass: 'pl-0!', render: (item) => <ProductInfo {...item} /> },
  { key: 'count', header: 'Cantidad', width: '96px', render: (item) => <Quantity {...item} /> },
  { key: 'salePrice', header: 'Precio unitario', width: 'max-content', render: (item) => <UnitPrice {...item} /> },
  { key: 'iva', header: 'IVA', width: 'min-content', render: (item) => <IvaRate {...item} /> },
  { key: 'discount', header: 'Descuento', width: '96px', render: (item) => <Discount {...item} /> },
  { key: 'price', header: 'Importe', width: 'minmax(auto,200px)', render: (item) => <LineTotal {...item} /> },
  { key: 'checkbox', header: '', width: '64px', align: 'center', class: 'p-0!', render: (item) => <ToggleItem {...item} /> }
]

export function ListView () {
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

    window.addEventListener('pageshow', restore)

    void refresh()

    return () => {
      controller?.abort()
      unsubscribe()
      window.removeEventListener('pageshow', restore)
    }
  }, [setProducts])
  
  if (isMobile) {
    return (
      <MobileListView
        listedItems={listedItems}
        onAddProduct={handleAddProduct}
      />
    )
  }
  
  return <>
    <Keybinds keys='Escape' onBind={() => (document.activeElement as any)?.blur()} hidden />
    <section class='h-full w-full flex flex-col gap-2 flex-1 p-4'>
      <div class='relative h-full' hidden={page !== 1}>
        { !listedItems.length && <div class='absolute z-4 left-1/2 top-1/2 -translate-1/2 flex flex-col gap-2 text-center text-base-content/60 font-semibold'>
          <span>Nada cargado todavía.</span>
          <span>Pulsa <kbd class='kbd'>F2</kbd> para buscar un artículo.</span>
        </div> }
        <Table
          id='loaded-products-in-new-sale'
          data={listedItems}
          columns={columns}
          class='h-full w-full text-sm rounded-lg *:rounded-lg [&_.cell]:p-2 overflow-hidden border border-base-content/20 bg-base-100 [&_.group:hover_.body-row]:bg-base-200 [&_.body-row]:transition-colors'
          stickyHeader
        />
      </div>
      <div class='h-[calc(100%-48px)] flex flex-col gap-2' hidden={page !== 2}>
        <div class='flex items-center justify-between gap-2'>
          <SearchBar
            placeholder='Busca por nombre, proveedor, marca...'
            class='flex-1'
            value={query}
            onSearch={setQuery}
          />

          <SearchBar
            placeholder='Busca por código'
            value={codeQuery}
            onSearch={setCodeQuery}
          />
        </div>
        <div
          class='flex-1 w-full overflow-y-auto rounded-lg border border-base-content/20 bg-base-100'
          aria-busy={searching}
          inert={searching}
        >
          { pagination.rows.map(({ id, title, subtitle, salePrice, saleCurrency, codes, provider, stock }) => {
            const mainCode = codes.find((c) => c?.isMain)?.code

            return (
              <Button
                key={`list-item-${id}`}
                class='w-full h-fit justify-start gap-4 p-3 px-4 focus-visible:border-base-content focus-visible:outline-0'
                onClick={() => handleAddProduct(id)}
              >
                <div class='max-w-md flex flex-col items-start flex-1'>
                  <strong class='text-start font-semibold line-clamp-2 wrap-anywhere text-base-content'>
                    {mainCode}
                    &nbsp;·&nbsp;
                    {title}
                  </strong>
                  <span class='text-xs text-start text-base-content/50 line-clamp-2 wrap-anywhere'>
                    ({provider}) {subtitle}
                  </span>
                </div>
                <div class='ml-auto flex items-center gap-4'>
                  <span class='text-base-content/70'>{stock}</span>
                  <strong class='text-base-content font-semibold'>{formatCurrency(salePrice, saleCurrency)}</strong>
                </div>
                <Icon class='size-5 text-base-content opacity-70'>
                  <IconPlus />
                </Icon>
              </Button>
            )
          }) }
          { !searching && results.length === 0 && (
            <div class='p-8 text-center text-sm text-base-content/50'>
              No se encontraron productos
            </div>
          ) }
        </div>
      </div>
      <div class='flex flex-wrap items-center gap-2'>
        <Button fill={page !== 1 ? 'ghost' : 'outline'} class={`${page !== 1 ? '' : 'current'} gap-3 [.current]:border-base-content/10 [.current]:bg-base-100`} onClick={() => setPage(1)}>
          <Icon class='size-5'>
            <IconList />
          </Icon>
          <strong class='font-semibold'>Listado de productos</strong>
          <Keybinds keys='F1' onBind={() => setPage(1)} when={whenToFocus} />
        </Button>

        <Button fill={page !== 2 ? 'ghost' : 'outline'} class={`${page !== 2 ? '' : 'current'} gap-3 [.current]:border-base-content/10 [.current]:bg-base-100`} onClick={() => setPage(2)}>
          <Icon class='size-4'>
            <IconSearch />
          </Icon>
          <strong class='font-semibold text-base-content/80'>Buscar</strong>
          <Keybinds keys='F2' onBind={() => setPage(2)} when={whenToFocus} />
        </Button>

        <LensButton products={products} onSelect={handleAddProduct} disabled={checkout} />

        { page === 2 && (
          <Pagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            pageSize={pagination.pageSize}
            start={pagination.start}
            end={pagination.end}
            total={pagination.total}
            onPageChange={pagination.changePage}
            onPageSizeChange={pagination.changePageSize}
            disabled={searching}
          />
        ) }
      </div>
    </section>
  </>
}
