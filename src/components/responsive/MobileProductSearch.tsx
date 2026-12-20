import { MobileProductResults } from './MobileProductResults'
import { useState } from 'preact/hooks'
import { useMobileStore } from '@/stores/mobileStore'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { createProductSearch } from '@/lib/search/lake/products'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconArrowLeft, IconSearch, IconX } from '../ui/Icons'

interface Props {
  onAddProduct: (id: string) => void
}

export function MobileProductSearch ({ onAddProduct }: Props) {
  const setNewSalePanel = useMobileStore((state) => state.setNewSalePanel)
  const products = useNewSaleStore((state) => state.products)
  const [query, setQuery] = useState('')

  const { results, searching } = useLakeSearch(products, query, createProductSearch)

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

      <MobileProductResults products={results} query={query} searching={searching} onAddProduct={product => handleAddProduct(product.id)} />
    </section>
  )
}
