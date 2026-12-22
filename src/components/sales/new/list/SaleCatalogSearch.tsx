import { PackageStock } from '@/components/packages/PackageStock'
import { useRef, useLayoutEffect } from 'preact/hooks'
import type { SaleListController } from '@/hooks/sales/useSaleList'
import { SearchBar } from '@/components/ui/search/simple/SearchBar'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconPlus } from '@/components/ui/Icons'
import { formatCurrency } from '@/utils/currencies'

export function SaleCatalogSearch ({ controller }: { controller: SaleListController }) {
  const { page, query, setQuery, codeQuery, setCodeQuery, searching, pagination, results, handleAddProduct } = controller

  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = 0 }, [pagination.scrollResetKey])

  return (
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
        ref={scroll}
        onScroll={event => pagination.onScrollPositionChange(event.currentTarget.scrollTop)}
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
                <span class='text-base-content/70'> <PackageStock id={id} stock={stock} /></span>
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
  )
}
