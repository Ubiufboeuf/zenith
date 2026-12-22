import { useSettings } from '@/stores/settingsStore'
import { useState } from 'preact/hooks'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { scanMatches } from '@/lib/sales/scanMatches'

type Lines = ReturnType<typeof useNewSaleStore.getState>['listedItems']

export function useSaleScanner ({ products, disabled, onSelect }: {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
}) {
  const [feedback, setFeedback] = useState('')
  const [pending, setPending] = useState('')
  const [paused, setPaused] = useState(false)
  const [last, setLast] = useState<{ id: string, draft: string | null, before: Lines, after: Lines }>()
  const total = useNewSaleStore(s => s.total)
  const currency = useNewSaleStore(s => s.currency)
  const lines = useNewSaleStore(s => s.listedItems)
  const draft = useNewSaleStore(s => s.draftId)
  const current = last && last.draft === draft && last.after === lines ? last : undefined

  function add (id: string) {
    setPending('')
    const state = useNewSaleStore.getState()
    const product = state.products.find(item => item.id === id)
    if (!product || disabled || paused || state.isCheckoutModalOpen || !onSelect(id)) {
      setFeedback('No se pudo agregar el artículo. Revisá la venta.')
      return false
    }
    const after = useNewSaleStore.getState().listedItems
    if (!useSettings.getState().continuous) setPaused(true)
    setLast({ id, draft: state.draftId, before: state.listedItems, after })
    setFeedback(product.title + ' · ' + after.find(item => item.productId === id)?.quantity + ' en la venta')
    return true
  }

  function undo () {
    const state = useNewSaleStore.getState()
    if (!current || state.draftId !== current.draft || state.listedItems !== current.after || state.isCheckoutModalOpen) return
    state.setListedItems(current.before)
    setLast(undefined)
    setFeedback('Última lectura deshecha')
  }


  function scan (code: string) {
    const matches = scanMatches(products, code)
    if (!matches.length) return setFeedback('No se encontró ningún producto con este código.')
    if (matches.length === 1) { add(matches[0].id); return }
    setFeedback('')
    setPending(code.trim())
  }

  function reset () {
    setFeedback('')
    setPending('')
    setPaused(false)
    setLast(undefined)
  }

  return {
    feedback, pending, setPending, paused, setPaused,
    current, total, currency, add, undo, scan, reset
  }
}
