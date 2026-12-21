import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedSale } from '@/types/linkTypes'
import { ProductPicker } from '../ProductPicker'
import { RemoteBackButton } from './RemoteBackButton'

export function RemoteProducts ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { enter, error, message, busy, run } = controller

  return <>
    <div class='flex items-center gap-3'>
      <RemoteBackButton onClick={() => enter('assistant')} />
      <span role='status' class={`text-sm truncate ${error || sale.paused ? 'text-warning' : 'text-accent'}`}>
        {sale.paused ? 'Cobro en curso' : busy ? 'Agregando…' : error || message}
      </span>
    </div>
    <ProductPicker add={(value, id) => run('scan', value, id)} disabled={busy || sale.paused} />
  </>
}
