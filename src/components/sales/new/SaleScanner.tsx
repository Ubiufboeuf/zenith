import { ScanActions } from '../../ui/ScannerControls'
import { getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { useState } from 'preact/hooks'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { scanMatches } from '@/lib/sales/scanMatches'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { BarcodeScanner } from '../../ui/BarcodeScanner'
import { ScanChoice } from './ScanChoice'

type Lines = ReturnType<typeof useNewSaleStore.getState>['listedItems']

export function SaleScanner ({ products, disabled, onSelect, close }: {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
  close: () => void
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

  return <>
    {pending && <ScanChoice code={pending} matches={scanMatches(products, pending)} choose={add} cancel={() => setPending('')} />}
    <BarcodeScanner continuous blocked={disabled || paused || !!pending} lens={{ products, onSelect: add, disabled }}
      onClose={close} onScan={code => {
        const matches = scanMatches(products, code)
        if (!matches.length) return setFeedback('No se encontró ningún producto con este código.')
        if (matches.length === 1) { add(matches[0].id); return }
        setFeedback('')
        setPending(code.trim())
      }}>
      <ScanActions sale paused={paused} toggle={() => setPaused(!paused)}
        message={feedback || 'Nueva venta'} total={getAmountToDisplayFromDefaultCurrency(total, currency, 2, 2)}
        error={feedback.startsWith('No se')} repeat={current && !disabled ? () => add(current.id) : undefined}
        undo={current && !disabled ? undo : undefined} />
    </BarcodeScanner>
  </>
}
