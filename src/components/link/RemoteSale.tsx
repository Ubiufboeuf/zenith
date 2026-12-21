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
  const { pending, sale, mode, enter, chooseProduct, cancelChoice } = controller

  return (
    <>
      { !sale || mode === 'hub' ? (
        <RemoteHub controller={controller} disconnect={disconnect} />
      ) : mode === 'mirror' ? (
        <SaleMirror sale={sale} close={() => enter('hub')} />
      ) : mode === 'products' ? (
        <RemoteProducts controller={controller} sale={sale} />
      ) : (
        <RemoteAssistant controller={controller} sale={sale} />
      ) }

      { sale && !sale.paused && (
        <RemoteScanner controller={controller} sale={sale} />
      ) }

      { pending && sale && !sale.paused && (
        <ScanChoice
          {...pending}
          cancel={cancelChoice}
          choose={chooseProduct}
        />
      ) }
    </>
  )
}
