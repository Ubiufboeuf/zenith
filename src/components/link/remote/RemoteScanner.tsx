import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { CameraModal } from '@/components/ui/camera/CameraModal'
import { MODALS } from '@/stores/modalStore'
import { ScanActions } from '@/components/ui/camera/CameraControls'

export function RemoteScanner ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { run, busy, paused, pending, count, error, message, last, setPaused, setScanning } = controller

  return (
    <CameraModal
      modal={MODALS.CAMERA_LINK_SALE}
      continuous
      lens={{ onAdd: (code, id) => { void run('scan', code, id) } }}
      blocked={busy || paused || sale.paused || !!pending}
      onOpen={() => setScanning(true)}
      onClose={() => setScanning(false)}
      onScan={value => {
        if (!paused && !sale.paused) void run('scan', value)
      }}
    >
      <ScanActions
        sale
        paused={paused}
        toggle={() => setPaused(!paused)}
        total={formatCurrency(sale.total, sale.currency)}
        message={busy ? 'Confirmando…' : error || message || (count + (count === 1 ? ' lectura' : ' lecturas'))}
        error={!!error}
        repeat={last && !busy && !sale.paused
          ? () => run('scan', last.code, last.productId)
          : undefined}
        undo={sale.undo && !busy && !sale.paused
          ? () => run('undo')
          : undefined}
      />
    </CameraModal>
  )
}
