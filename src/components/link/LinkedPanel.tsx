import { Button } from '../ui/Button'
import { Permissions } from './Permissions'
import { RemoteSale } from './RemoteSale'
import { useLinkDisconnect } from '@/hooks/link/useLinkDisconnect'
import type { LinkDevice } from '@/types/linkTypes'
import { link } from '@/models/link'

export function LinkedPanel ({ peer, onShare }: { peer: LinkDevice, onShare: () => void }) {
  const { message, busy, leave } = useLinkDisconnect()

  const disconnect = <Button fill='ghost' disabled={busy} onClick={() => leave(link.isHost() ? peer.id : undefined)}>Desvincular{link.isHost() ? " " + peer.name : ""}</Button>
  return <>
    {link.isGuest() ? <RemoteSale disconnect={disconnect} /> : <div class='flex flex-col gap-3'>
      <p class='text-sm'>Al compartir la venta, {peer.name} podrá agregar y editar artículos.</p>
      <Button color='accent' width='block' disabled={!peer.connected} onClick={onShare}>Compartir venta</Button>
      <div class='grid gap-2 sm:grid-cols-2'>
        <a class='btn btn-soft' href='/products/new'>Nuevo producto</a>
        <a class='btn btn-soft' href='/products'>Productos</a>
      </div>
      <Permissions guest={peer.id} />
    </div>}
    {message && <p role='alert' class='text-error text-sm'>{message}</p>}
    {!link.isGuest() && disconnect}
  </>
}
