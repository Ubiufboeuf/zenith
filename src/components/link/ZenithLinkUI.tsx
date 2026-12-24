import { useEffect, useState } from 'preact/hooks'
import { link } from '@/models/link'
import { useLinkDisconnect } from '@/hooks/link/useLinkDisconnect'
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

  const [selectedId, select] = useState('')
  const [inviting, invite] = useState(false)
  const { busy, leave, message } = useLinkDisconnect()
  const devices = link.getDevices()
  const active = devices.find(device => device.id === selectedId) ?? peer
  useEffect(() => link.on('device:connected', device => {
    select(device.id)
    invite(false)
  }), [])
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
        {link.isHost() && peer ? devices.filter(device => device.connected).length + ' de ' + devices.length + ' en línea' : peer ? (peer.connected ? 'Link · ' + peer.name : 'Reconectando con ' + peer.name) : statusText[status]}
      </p>
      {online && !changing && (active && link.isHost() ? <>
        <div class='flex flex-col gap-2'>
          {devices.map(device => <button key={device.id} type='button' aria-pressed={active.id === device.id}
            class={`btn justify-between ${active.id === device.id ? 'btn-soft btn-accent' : 'btn-ghost'}`}
            onClick={() => select(device.id)}>
            {device.name}<span class='text-xs'>{device.connected ? 'En línea' : 'Reconectando'}</span>
          </button>)}
          <Button fill='soft' onClick={() => invite(!inviting)}>{inviting ? 'Cancelar invitación' : 'Vincular otro dispositivo'}</Button>
          {inviting && <HostPanel />}
        </div>
        <LinkedPanel key={active.id} peer={active} onShare={() => openSale(active.id)} />
        <Button fill='ghost' disabled={busy} onClick={() => { if (confirm('¿Desvincular todos los dispositivos?')) void leave() }}>Desvincular todos</Button>
        {message && <p role='alert'>{message}</p>}
      </> : active ? <LinkedPanel key={active.id} peer={active} onShare={() => {}} />
        : selected === 'host' ? <HostPanel /> : <GuestPanel token={token} />)}
      {status === 'disconnected' && <Button onClick={reconnect}>Reconectar</Button>}
    </div>
  </section>
}
