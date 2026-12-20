import { openSale, Permissions } from './LinkPresence'
import { RemoteSale } from './RemoteSale'
import { useEffect, useState } from 'preact/hooks'
import { Tabs } from '../ui/Tabs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconScan } from '../ui/Icons'
import { HostPanel, statusText, errorMessage } from './HostPanel'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { link } from '@/models/link'
import type { LinkDevice, LinkRole, LinkStatus } from '@/types/linkTypes'

function readToken (text: string) {
  try {
    const url = new URL(text)
    if (url.pathname.replace(/\/$/, '') !== '/link') return
    return /^#join=([a-f0-9]{48})$/.exec(url.hash)?.[1]
  } catch {
    return
  }
}

function GuestPanel ({ token }: { token?: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)

  async function join (value: string) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await link.joinSession(value)
    } catch (error) {
      setError(errorMessage(error))
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  function scan (value: string) {
    setScanning(false)
    const key = readToken(value)
    if (key) void join(key)
    else setError('Ese QR no es una invitación de Zenith Link.')
  }

  return <div class='flex flex-col items-center gap-5 text-center'>
    {token && <Button color='accent' width='block' disabled={busy} onClick={() => join(token)}>Aceptar invitación del QR</Button>}
    <p class='text-sm text-base-content/70'>Ingresá los seis dígitos que aparecen en el dispositivo anfitrión.</p>
    <label class='otp otp-joined sm:otp-lg cursor-text'>
      {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
      <input type='text' aria-label='Código del anfitrión' autoComplete='one-time-code' inputMode='numeric'
        value={code} disabled={busy} maxLength={6} pattern='[0-9]{6}' onInput={event => {
          const input = event.currentTarget
          input.value = input.value.replace(/\D/g, '')
          setCode(input.value)
          setError('')
          if (input.value.length === 6) void join(input.value)
        }} />
    </label>
    {busy && <p role='status'>Vinculando…</p>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    <Button color='accent' fill='soft' disabled={busy} onClick={() => setScanning(true)}>
      <Icon class='size-5'><IconScan /></Icon>
      Escanear QR
    </Button>
    {scanning && <BarcodeScanner onScan={scan} onClose={() => setScanning(false)} />}
  </div>
}

function LinkedPanel ({ peer, onShare }: { peer: LinkDevice, onShare: () => void }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function leave () {
    setBusy(true)
    setMessage('')
    try {
      await link.leaveSession()
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const disconnect = <Button fill='ghost' disabled={busy} onClick={leave}>Desvincular</Button>
  return <>
    {link.isGuest() ? <RemoteSale disconnect={disconnect} /> : <div class='flex flex-col gap-3'>
      <p class='text-sm'>Al compartir la venta, {peer.name} podrá agregar y editar artículos.</p>
      <Button color='accent' width='block' onClick={onShare}>Compartir venta</Button>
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

export function ZenithLinkUI () {
  const [selected, setSelected] = useState<LinkRole>('host')
  const [token, setToken] = useState<string>()
  const [status, setStatus] = useState<LinkStatus>('disconnected')
  const [peer, setPeer] = useState<LinkDevice>()
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    const key = readToken(location.href)
    if (key) {
      setToken(key)
      setSelected('guest')
      history.replaceState(history.state, '', location.pathname + location.search)
    }
    const off = link.on('status:change', setStatus)
    const unsubscribe = link.on('session:change', () => {
      const other = link.getDevices()[0]
      setPeer(other)
      if (other) {
        setToken(undefined)
        setSelected(link.isGuest() ? 'guest' : 'host')
      }
    })
    if (link.isGuest()) setSelected('guest')
    setPeer(link.getDevices()[0])
    setStatus(link.getStatus())
    link.connect()
    return () => {
      off()
      unsubscribe()
      link.disconnect()
    }
  }, [])

  async function switchRole () {
    setChanging(true)
    setSelected(selected === 'host' ? 'guest' : 'host')
    setToken(undefined)
    try {
      if (link.isConnected()) await link.leaveSession()
    } catch {
      link.disconnect()
      link.connect()
    } finally {
      setChanging(false)
    }
  }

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
      {status === 'disconnected' && <Button onClick={() => link.connect()}>Reconectar</Button>}
    </div>
  </section>
}
