import { Tabs } from '../ui/Tabs'
import { Button } from '../ui/Button'
import { HostPanel } from './HostPanel'
import { GuestPanel } from './GuestPanel'
import { LinkedPanel } from './LinkedPanel'
import { useLinkSession } from '@/hooks/link/useLinkSession'
import { statusText } from '@/lib/link/presentation'
import { openSale } from '@/lib/link/permissions'

export function ZenithLinkUI () {
  const { selected, token, status, peer, changing, switchRole, reconnect } = useLinkSession()

  const online = status === 'connected' || status === 'waiting'
  return <section class='mx-auto w-full max-w-lg flex flex-col gap-3 p-2 sm:p-4 min-w-0 h-fit has-[.link-hub]:max-w-3xl has-[.link-assistant]:max-w-6xl has-[.link-products]:max-w-none has-[.link-products]:h-full'>
    {!peer && <fieldset disabled={changing || !online} class='min-w-0'>
      <Tabs key={selected} id='link' class='tabs-lift w-full *:flex-1 *:font-bold *:uppercase *:tracking-widest'
        setter={switchRole}
        tabs={[
          { id: 'host', label: 'Anfitrión', default: selected === 'host' },
          { id: 'guest', label: 'Huésped', default: selected === 'guest' }
        ]}
      />
    </fieldset>}
    <div class='bg-base-100 border border-base-content/15 rounded-xl p-3 sm:p-5 flex flex-col gap-4 has-[.link-products]:bg-transparent has-[.link-products]:border-0 has-[.link-products]:p-0 has-[.link-products]:gap-3 has-[.link-products]:flex-1 min-h-0'>
      <p role='status' class='flex gap-2 justify-center items-center text-sm font-semibold'>
        <span class={`size-2 rounded-full ${online && peer?.connected !== false ? 'bg-success' : 'bg-warning'}`} />
        {peer ? (peer.connected ? 'Link · ' + peer.name : 'Reconectando con ' + peer.name) : statusText[status]}
      </p>
      {online && !changing && (peer
        ? <LinkedPanel key={peer.id} peer={peer} onShare={() => openSale(peer.id)} />
        : selected === 'host' ? <HostPanel /> : <GuestPanel token={token} />)}
      {status === 'disconnected' && <Button onClick={reconnect}>Reconectar</Button>}
    </div>
  </section>
}
