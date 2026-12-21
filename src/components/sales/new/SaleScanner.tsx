import { ScanActions } from '../../ui/ScannerControls'
import { getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { scanMatches } from '@/lib/sales/scanMatches'
import { BarcodeScanner } from '../../ui/BarcodeScanner'
import { ScanChoice } from './ScanChoice'
import { useSaleScanner } from '@/hooks/sales/useSaleScanner'

export function SaleScanner ({ products, disabled, onSelect, close }: {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
  close: () => void
}) {
  const { feedback, pending, setPending, paused, setPaused, current, total, currency, add, undo, scan } = useSaleScanner({ products, disabled, onSelect })

  return <>
    {pending && <ScanChoice code={pending} matches={scanMatches(products, pending)} choose={add} cancel={() => setPending('')} />}
    <BarcodeScanner continuous blocked={disabled || paused || !!pending} lens={{ products, onSelect: add, disabled }}
      onClose={close} onScan={scan}>
      <ScanActions sale paused={paused} toggle={() => setPaused(!paused)}
        message={feedback || 'Nueva venta'} total={getAmountToDisplayFromDefaultCurrency(total, currency, 2, 2)}
        error={feedback.startsWith('No se')} repeat={current && !disabled ? () => add(current.id) : undefined}
        undo={current && !disabled ? undo : undefined} />
    </BarcodeScanner>
  </>
}
