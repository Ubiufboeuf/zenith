import { formatCurrency } from '@/utils/currencies'
import type { LensHit, ProductLensProps } from '@/types/lensTypes'
import type { Item } from '@/lib/lens/engine'

interface Props {
  hit: LensHit
  index: number
  options: Pick<ProductLensProps, 'onSelect' | 'onAdd' | 'disabled' | 'label'>
  select: (product: Item) => void
}

export function LensResult ({ hit, index, options, select }: Props) {
  const { product, url, similarity, matched, code, lexical } = hit
  const { onSelect, onAdd, disabled, label } = options
  const main = product.codes.find(c => c?.isMain)?.code || product.codes.find(c => c?.code)?.code
  const className = 'flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto'
  const content = <>
    {url ? <img class='size-14 shrink-0 object-contain' src={url} alt='' /> : <span class='badge badge-soft'>{index + 1}</span>}
    <span>
      <b>{product.title}</b>
      {product.subtitle && <span class='line-clamp-2 text-xs opacity-65'>{product.subtitle}</span>}
      <small>{formatCurrency(product.salePrice, product.saleCurrency)} · Stock {product.stock}{main ? ' · ' + main : ''}</small>
      <small>{[code ? 'Código' : lexical ? matched.join(' · ') : '', similarity > .39 ? 'Imagen' : ''].filter(Boolean).join(' + ')}</small>
    </span>
  </>

  if (onSelect || onAdd) return (
    <button type='button' class={className} disabled={disabled || (!onSelect && !main)} onClick={() => select(product)}>
      {content}<strong>{label ?? 'Agregar'}</strong>
    </button>
  )

  return <a class={className} href={'/products/' + product.id}>{content}<strong>Ver →</strong></a>
}
