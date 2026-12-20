import { useState } from 'preact/hooks'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { Icon } from '../ui/Icon'
import { IconScan } from '../ui/Icons'

interface Props {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
}

export function LensButton ({ products, disabled, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  return <>
    <button type='button' class='btn btn-soft shrink-0 gap-2' aria-haspopup='dialog'
      disabled={disabled || !products.length} title='Escáner / Lens' onClick={() => { setFeedback(''); setOpen(true) }}>
      <Icon class='size-5'><IconScan /></Icon>Escáner
    </button>
    {open && <BarcodeScanner lens={{ products, onSelect, disabled }} feedback={feedback} onClose={() => setOpen(false)} onScan={code => {
      const found = products.filter(p => p.codes.some(c => c?.code === code))
      if (found.length === 1 && !disabled && onSelect(found[0].id)) setOpen(false)
      else setFeedback('No hay una coincidencia única disponible.')
    }} />}
  </>
}
