import { useState } from 'preact/hooks'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { SaleScanner } from '../sales/new/SaleScanner'
import { Icon } from '../ui/Icon'
import { IconScan } from '../ui/Icons'

interface Props {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
}

export function LensButton ({ products, disabled, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  return <>
    <button type='button' class='btn btn-soft shrink-0 gap-2' aria-haspopup='dialog'
      disabled={disabled || !products.length} title='Escáner / Lens' onClick={() => setOpen(true)}>
      <Icon class='size-5'><IconScan /></Icon>Escáner
    </button>
    {open && <SaleScanner products={products} disabled={disabled} onSelect={onSelect} close={() => setOpen(false)} />}
  </>
}
