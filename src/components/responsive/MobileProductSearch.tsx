import { useState } from 'preact/hooks'
import { useMobileStore } from '@/stores/mobileStore'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { formatCurrency } from '@/utils/currencies'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconArrowLeft, IconPlus, IconSearch, IconX } from '../ui/Icons'
import { Pagination } from '../ui/search/Pagination'
import { usePagination } from '@/hooks/usePagination'

interface Props {
  onAddProduct: (id: string) => void
}

export function MobileProductSearch ({ onAddProduct }: Props) {
  const setNewSalePanel = useMobileStore((state) => state.setNewSalePanel)
  const products = useNewSaleStore((state) => state.products)
  const [query, setQuery] = useState('')

  const { results, searching } = useLakeSearch(products, query, createProductSearch)
  const pagination = usePagination(results, query)

  function handleAddProduct (id: string) {
    onAddProduct(id)
    setNewSalePanel('products')
  }

  return (
    <section class='fixed inset-0 z-30 w-dvw h-dvh flex flex-col bg-base-200'>
      <header class='h-16 shrink-0 flex items-center gap-2 px-2 border-b border-base-content/20 bg-base-100'>
        <Button fill='ghost' shape='square' title='Volver a productos' onClick={() => setNewSalePanel('products')}>
          <Icon><IconArrowLeft /></Icon>
        </Button>
        <h1 class='text-lg font-semibold'>Buscar productos</h1>
      </header>

      <div class='shrink-0 px-2 pt-3 pb-2 flex flex-col gap-2'>
        <div class='input w-full'>
          <Icon class='size-4 opacity-50'><IconSearch /></Icon>
          <input
            type='search'
            aria-label='Buscar productos'
            placeholder='Busca por código, nombre, marca...'
            class='h-full w-full min-w-0 text-sm line-clamp-1 text-ellipsis [&::-webkit-search-cancel-button]:hidden'
            value={query}
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
          {query && (
            <button type='button' aria-label='Limpiar búsqueda' class='shrink-0 opacity-60' onClick={() => setQuery('')}>
              <Icon class='size-4'><IconX /></Icon>
            </button>
          )}
        </div>
        <span class='px-2 text-xs text-base-content/60'>
          {results.length} producto{results.length === 1 ? '' : 's'}
        </span>
      </div>

      <div
        class='flex-1 min-h-0 overflow-y-auto px-2 pb-4'
        aria-busy={searching}
        inert={searching}
      >
        <div class='flex flex-col gap-2'>
          {pagination.rows.map((product) => {
            const { id, title, subtitle, codes, salePrice, saleCurrency, stock } = product
            const mainCode = codes.find((code) => code?.isMain)?.code

            return (
              <button
                key={id}
                type='button'
                class='card w-full p-3 gap-2 border border-base-content/20 bg-base-100 text-left active:bg-base-200'
                onClick={() => handleAddProduct(id)}
              >
                <div class='flex items-start gap-3 w-full'>
                  <div class='flex-1 min-w-0 flex flex-col gap-1'>
                    <span class='font-semibold line-clamp-2 wrap-anywhere'>{mainCode ? `${mainCode} · ` : ''}{title}</span>
                    {subtitle && <span class='text-xs text-base-content/60 line-clamp-2 wrap-anywhere'>{subtitle}</span>}
                  </div>
                  <Icon class='size-5 shrink-0 text-primary'><IconPlus /></Icon>
                </div>
                <div class='flex items-center justify-between gap-2 w-full'>
                  <span class={`text-sm ${stock <= 0 ? 'text-error' : 'text-base-content/60'} badge badge-soft`}>{stock} un</span>
                  {/* <span class='badge badge-soft'>{stock}</span> */}
                  <strong class='font-semibold'>{formatCurrency(salePrice, saleCurrency)}</strong>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <footer class='shrink-0 border-t border-base-content/20 bg-base-100'>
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
      </footer>
    </section>
  )
}
