import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { BarcodeScanner } from '../../ui/BarcodeScanner'
import { ScanActions } from '../../ui/ScannerControls'

export function RemoteScanner ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { run, busy, paused, pending, count, error, message, last, setPaused, setScanning } = controller

  return <BarcodeScanner continuous lens={{ onAdd: (code, id) => { void run('scan', code, id) } }} blocked={busy || paused || !!pending}
    onScan={value => { if (!paused) void run('scan', value) }} onClose={() => setScanning(false)}>
    <ScanActions sale paused={paused} toggle={() => setPaused(!paused)} total={formatCurrency(sale.total, sale.currency)}
      message={busy ? 'Confirmando…' : error || message || (count + (count === 1 ? ' lectura' : ' lecturas'))} error={!!error}
      repeat={last && !busy ? () => run('scan', last.code, last.productId) : undefined}
      undo={sale.undo && !busy ? () => run('undo') : undefined} />
  </BarcodeScanner>
}
