import type { SaleDetail } from '@/types/sales/saleTypes'
import { formatCurrency } from '@/utils/currencies'

interface Props {
  saleDetails: SaleDetail[]
  loading: boolean
}

function SaleProductCard ({ snapshot, quantity, unitPriceAtMoment, currency, discount, ivaRate }: SaleDetail) {
  const { id, title, subtitle, brand, category, codes } = snapshot
  const total = quantity * unitPriceAtMoment * (1 - discount / 100)

  return (
    <article class='card w-full min-w-0 p-3 gap-3 border border-base-content/20 bg-base-100'>
      <div class='flex flex-col gap-1'>
        <a
          href={`/products/${id}`}
          class='link link-hover font-semibold wrap-anywhere'
        >
          {title}
        </a>

        { subtitle && (
          <span class='text-xs text-base-content/60 wrap-anywhere'>
            {subtitle}
          </span>
        ) }

        <span class='text-xs text-base-content/50 wrap-anywhere'>
          {[brand, category].filter(Boolean).join(' · ')}
        </span>

        <div class='flex flex-wrap gap-1'>
          { codes.map((code) => code && (
            <span
              key={code.id}
              class='badge badge-soft badge-sm max-w-full h-auto wrap-anywhere'
            >
              {code.code}
            </span>
          )) }
        </div>
      </div>

      <div class='grid grid-cols-2 gap-3 text-sm'>
        <div class='flex flex-col gap-1'>
          <span class='text-xs text-base-content/60'>Cantidad</span>
          <strong>{quantity}</strong>
        </div>

        <div class='flex flex-col gap-1 text-end'>
          <span class='text-xs text-base-content/60'>Precio unitario</span>
          <strong>{formatCurrency(unitPriceAtMoment, currency)}</strong>
        </div>

        <div class='flex flex-col gap-1'>
          <span class='text-xs text-base-content/60'>Descuento</span>
          <span class='text-secondary'>
            {discount > 0 ? `${discount}%` : '—'}
          </span>
        </div>

        <div class='flex flex-col gap-1 text-end'>
          <span class='text-xs text-base-content/60'>IVA</span>
          <span>{ivaRate}%</span>
        </div>
      </div>

      <div class='flex items-center justify-between gap-2 pt-2 border-t border-base-content/10'>
        <span class='text-sm text-base-content/60'>Importe</span>
        <strong class='text-lg'>
          {formatCurrency(total, currency)}
        </strong>
      </div>
    </article>
  )
}

export function MobileProductsList ({ saleDetails, loading }: Props) {
  return (
    <div class='flex flex-col gap-2'>
      <h2 class='text-sm font-semibold text-base-content/70 px-1'>
        Productos{loading ? '' : ` · ${saleDetails.length}`}
      </h2>

      { loading
        ? Array.from({ length: 3 }, (_, id) => (
          <div key={id} class='skeleton w-full h-48 rounded-lg' />
        ))
        : saleDetails.map((detail) => (
          <SaleProductCard key={detail.id} {...detail} />
        ))
      }

      { !loading && !saleDetails.length && (
        <span class='text-sm text-center text-base-content/50 p-4'>
          No hay productos
        </span>
      ) }
    </div>
  )
}
