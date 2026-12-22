import { PackageStock } from '@/components/packages/PackageStock'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { formatCurrency } from '@/utils/currencies'
import { Icon } from '../ui/Icon'
import { Pagination } from '../ui/search/Pagination'
import { usePagination } from '@/hooks/usePagination'
import { ProductThumbnail } from '../products/ProductThumbnail'
import { IconPlus } from '../ui/Icons'
import type { ProductWithCodes } from '@/types/products/productTypes'

interface Props {
  products: ProductWithCodes[]
  query: string
  resetKey?: string
  searching: boolean
  loading?: boolean
  disabled?: boolean
  requireCode?: boolean
  onAddProduct?: (product: ProductWithCodes) => void
}

export function MobileProductResults ({ products, query, searching, loading, disabled, requireCode, onAddProduct, resetKey }: Props) {
  const pagination = usePagination(products, resetKey ?? query)
  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = 0 }, [pagination.scrollResetKey])
  return (
    <>
      <div
        ref={scroll}
        onScroll={event => pagination.onScrollPositionChange(event.currentTarget.scrollTop)}
        class='flex-1 min-h-0 overflow-y-auto px-2 pb-4'
        aria-busy={searching}
        inert={searching}
      >
        <div class='flex flex-col gap-2'>
          {loading ? <span class='loading loading-spinner mx-auto' /> : !searching && !products.length && <p class='text-center text-sm opacity-65'>No se encontraron resultados</p>}
          {pagination.rows.map((product) => {
            const { id, title, subtitle, codes, salePrice, saleCurrency, stock } = product
            const mainCode = codes.find((code) => code?.isMain)?.code

            if (!onAddProduct) return (
              <article key={id} class='card p-3 gap-3 border border-base-content/20 bg-base-100'>
                <div class='flex gap-3 items-center'>
                  <ProductThumbnail productId={id} imageId={product.coverImageId} />
                  <div class='flex flex-col min-w-0'>
                    <a class='link link-hover font-semibold wrap-anywhere' href={`/products/${id}`}>{title}</a>
                    {subtitle && <small class='line-clamp-2 wrap-anywhere opacity-70'>{subtitle}</small>}
                  </div>
                </div>
                <div class='flex flex-wrap justify-between gap-2 text-sm'>
                  <span class='wrap-anywhere'>{[product.category, product.brand].filter(Boolean).join(' · ')}</span>
                  <span class={`badge badge-soft ${stock <= 0 ? 'badge-error' : ''}`}><PackageStock id={id} stock={stock} suffix=' un' /></span>
                </div>
                <div class='flex flex-wrap gap-2'>
                  {codes.map(entry => entry && <span key={entry.code} class='text-xs wrap-anywhere' title={entry.isMain ? 'Principal' : 'Secundario'}>
                    {entry.isMain ? <strong>{entry.code}</strong> : entry.code}
                  </span>)}
                </div>
                <div class='flex items-center justify-between flex-wrap gap-2'>
                  <span class='text-sm opacity-70'>Costo {formatCurrency(product.costPrice, product.costCurrency)}</span>
                  <strong>{formatCurrency(salePrice, saleCurrency)}</strong>
                </div>
              </article>
            )

            return (
              <button
                key={id}
                disabled={disabled || (requireCode && !product.codes.some(entry => entry?.code))}
                aria-label={'Agregar ' + title}
                type='button'
                class='card w-full p-3 gap-2 border border-base-content/20 bg-base-100 text-left active:bg-base-200 disabled:opacity-50'
                onClick={() => onAddProduct(product)}
              >
                <div class='flex items-start gap-3 w-full'>
                  <div class='flex-1 min-w-0 flex flex-col gap-1'>
                    <span class='font-semibold line-clamp-2 wrap-anywhere'>{mainCode ? `${mainCode} · ` : ''}{title}</span>
                    {subtitle && <span class='text-xs text-base-content/60 line-clamp-2 wrap-anywhere'>{subtitle}</span>}
                  </div>
                  <Icon class='size-5 shrink-0 text-primary'><IconPlus /></Icon>
                </div>
                <div class='flex items-center justify-between gap-2 w-full'>
                  <span class={`text-sm ${stock <= 0 ? 'text-error' : 'text-base-content/60'} badge badge-soft`}><PackageStock id={id} stock={stock} suffix=' un' /></span>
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
          pending={pagination.pending}
          added={pagination.added}
          onApplyPending={pagination.applyPending}
          disabled={searching}
        />
      </footer>
    </>
  )
}
