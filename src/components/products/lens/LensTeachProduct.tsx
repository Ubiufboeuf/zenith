import { useState } from 'preact/hooks'
import { formatCurrency } from '@/utils/currencies'
import type { Item } from '@/lib/lens/engine'

export function LensTeachProduct ({ term, setTerm, results, searching, choose }: {
  term: string
  setTerm: (value: string) => void
  results: Item[]
  searching: boolean
  choose: (product: Item) => void
}) {
  const [limit, setLimit] = useState(10)

  return <section class='flex flex-col gap-2' aria-busy={searching}>
    <p>Elegí el producto. Se guarda una firma visual en este navegador y se reemplaza su referencia local anterior.</p>
    <input class='input w-full' type='search' aria-label='Buscar producto para Lens'
      placeholder='Busca por título, categoría, código...' value={term} onInput={e => {
        setTerm(e.currentTarget.value)
        setLimit(10)
      }} />
    {searching ? <p role='status'>Buscando…</p> : <>
      {results.slice(0, limit).map(product => {
        const code = product.codes.find(c => c?.isMain)?.code
        return <button key={product.id} type='button' class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary'
          onClick={() => choose(product)}>
          <span class='min-w-0 flex-1 wrap-anywhere'>
            <b>{product.title}</b>
            {product.subtitle && <small class='line-clamp-2'>{product.subtitle}</small>}
            <small class='block opacity-75'>{code && code + ' · '}{formatCurrency(product.salePrice, product.saleCurrency)}</small>
          </span>
          <strong>Guardar</strong>
        </button>
      })}
      {!results.length && <p role='status'>Sin resultados</p>}
      {results.length > limit && <button type='button' class='btn btn-soft' onClick={() => setLimit(limit + 10)}>Mostrar más</button>}
    </>}
  </section>
}
