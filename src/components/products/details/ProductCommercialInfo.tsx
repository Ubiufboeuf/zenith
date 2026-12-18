import type { ProductDetailsSectionProps } from '@/types/products/productTypes'
import { formatCurrency } from '@/utils/currencies'

export function ProductCommercialInfo ({ product }: ProductDetailsSectionProps) {
  return (
    <section class='bg-base-100 rounded-2xl border border-base-content/10 overflow-hidden'>
      <div class='grid grid-cols-2 divide-x divide-base-content/10'>
        <div class='flex flex-col gap-2 p-4 sm:p-6 min-w-0'>
          <span class='text-sm text-base-content/60'>
            Precio de venta
          </span>

          {product ? (
            <span class='text-xl sm:text-3xl font-semibold tracking-tight tabular-nums wrap-anywhere'>
              {formatCurrency(product.salePrice, product.saleCurrency)}
            </span>
          ) : (
            <div class='skeleton h-9 w-36 max-w-full' />
          )}
        </div>

        <div class='flex flex-col gap-2 p-4 sm:p-6 min-w-0'>
          <span class='text-sm text-base-content/60'>
            Stock actual
          </span>

          {product ? (
            <div class='flex flex-wrap items-center gap-2'>
              <span class={`text-xl sm:text-3xl font-semibold tracking-tight tabular-nums wrap-anywhere ${
                product.stock < 0
                  ? 'text-error'
                  : product.stock === 0
                    ? 'text-base-content/50'
                    : 'text-base-content'
              }`}>
                {product.stock.toLocaleString('es-UY', {
                  maximumFractionDigits: 20
                })}
              </span>

              {product.stock <= 0 && (
                <span class={`badge badge-soft badge-sm ${
                  product.stock < 0 ? 'badge-error' : 'badge-neutral'
                }`}>
                  {product.stock < 0 ? 'Negativo' : 'Sin stock'}
                </span>
              )}
            </div>
          ) : (
            <div class='skeleton h-9 w-20 max-w-full' />
          )}
        </div>
      </div>

      <div class='flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-t border-base-content/10'>
        <span class='text-sm text-base-content/60'>
          Precio de compra
        </span>

        {product ? (
          <span class='text-sm font-medium tabular-nums text-right wrap-anywhere'>
            {formatCurrency(product.costPrice, product.costCurrency)}
          </span>
        ) : (
          <div class='skeleton h-5 w-24' />
        )}
      </div>
    </section>
  )
}
