import { useState } from 'preact/hooks'
import { lazy, Suspense } from 'preact/compat'
import type { ProductWithCodes } from '@/types/products/productTypes'

const Lens = lazy(async () => ({ default: (await import('./ProductLens')).ProductLens }))

interface Props {
  products: ProductWithCodes[]
  disabled?: boolean
  onAdd?: (code: string) => void
  onSelect?: (id: string) => boolean
}

export function LensButton ({ products, disabled, onAdd, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  return <>
    <button type='button' class='btn btn-soft shrink-0 gap-2' aria-haspopup='dialog'
      disabled={disabled || !products.length || open} title='Buscar por imagen' onClick={() => setOpen(true)}>
      <svg aria-hidden='true' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'>
        <path d='M3 8V6a3 3 0 0 1 3-3h2m8 0h2a3 3 0 0 1 3 3v2M3 16v2a3 3 0 0 0 3 3h2m8 0h2a3 3 0 0 0 3-3v-2'/><circle cx='12' cy='12' r='4'/>
      </svg>
      Lens
    </button>
    {open && <Suspense fallback={null}>
      <Lens products={products} disabled={disabled} onAdd={onAdd} onSelect={onSelect} close={() => setOpen(false)} />
    </Suspense>}
  </>
}
