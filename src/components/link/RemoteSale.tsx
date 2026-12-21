import type { ComponentChildren } from 'preact'
import { useRemoteSale } from '@/hooks/link/useRemoteSale'
import { ScanChoice } from '../sales/new/ScanChoice'
import { SaleMirror } from './SaleMirror'
import { RemoteHub } from './remote/RemoteHub'
import { RemoteScanner } from './remote/RemoteScanner'
import { RemoteProducts } from './remote/RemoteProducts'
import { RemoteAssistant } from './remote/RemoteAssistant'

export function RemoteSale ({ disconnect }: { disconnect: ComponentChildren }) {
  const controller = useRemoteSale()
  const { pending, scanning, sale, mode, enter, chooseProduct, cancelChoice } = controller
  const choice = pending && <ScanChoice {...pending} cancel={cancelChoice} choose={chooseProduct} />

  if (scanning && sale && !sale.paused) return <>{choice}<RemoteScanner controller={controller} sale={sale} /></>
  if (mode === 'mirror' && sale) return <SaleMirror sale={sale} close={() => enter('hub')} />
  if (!sale || mode === 'hub') return <RemoteHub controller={controller} disconnect={disconnect} />
  if (mode === 'products') return <>{choice}<RemoteProducts controller={controller} sale={sale} /></>

  return <>{choice}<RemoteAssistant controller={controller} sale={sale} /></>
}
