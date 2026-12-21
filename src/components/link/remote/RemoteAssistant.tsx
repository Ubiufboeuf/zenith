import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { RemoteBackButton } from './RemoteBackButton'
import { RemoteCommands } from './RemoteCommands'
import { RemoteSaleItems } from './RemoteSaleItems'

export function RemoteAssistant ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { enter, busy, error, message, run } = controller

  return <div class='link-assistant flex flex-col gap-4 min-w-0'>
    <div class='flex items-center justify-between gap-2'>
      <RemoteBackButton onClick={() => enter('hub')} />
      <strong class='text-xl tabular-nums'>{formatCurrency(sale.total, sale.currency)}</strong>
    </div>
    {sale.paused && <p class='text-warning text-sm' role='status'>El anfitrión está cobrando. Edición pausada.</p>}
    <fieldset class='min-w-0 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(20rem,2fr)_3fr]' disabled={busy || sale.paused}>
      <RemoteCommands controller={controller} sale={sale} />
      <RemoteSaleItems controller={controller} sale={sale} />
    </fieldset>
    {busy && <p role='status' class='text-sm'>Esperando al anfitrión…</p>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    {message && <p role='status' class='text-sm text-accent'>{message}</p>}
    <button class='btn btn-ghost btn-xs self-start' disabled={busy} onClick={() => run('refresh')}>Actualizar venta</button>
  </div>
}
