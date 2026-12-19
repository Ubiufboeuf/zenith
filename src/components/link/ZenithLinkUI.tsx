import { lazy, Suspense } from 'preact/compat'
import { RemoteSale } from './RemoteSale'
import { useEffect, useState } from 'preact/hooks'
import { Tabs } from '../ui/Tabs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconConnection, IconScan } from '../ui/Icons'
import { HostPanel, statusText, errorMessage } from './HostPanel'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { link } from '@/models/link'
import type { LinkDevice, LinkRole } from '@/types/linkTypes'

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
    <label class='otp otp-joined otp-lg cursor-text'>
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

const Workspace = lazy(async () => ({ default: (await import('../sales/new/NewSaleWorkspace')).NewSaleWorkspace }))

function LinkedPanel ({ peer, onShare }: { peer: LinkDevice, onShare: () => void }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [received, setReceived] = useState(0)

  useEffect(() => link.on('link:ping', () => setReceived(n => n + 1)), [])

  async function run (action: 'ping' | 'leave') {
    setBusy(true)
    setMessage('')
    try {
      if (action === 'leave') await link.leaveSession()
      else {
        const start = performance.now()
        await link.ping()
        setMessage(`Señal confirmada en ${Math.round(performance.now() - start)} ms`)
      }
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <>
    {link.isGuest() ? <RemoteSale /> : <div class='flex flex-col gap-3'>
      <h2 class='font-semibold text-lg'>Dispositivos vinculados</h2>
      <p class='text-sm'>Podés abrir la venta de esta pestaña y compartirla con {peer.name}. Podrá agregar artículos y cambiar precios, cantidades y descuentos.</p>
      <Button color='accent' width='block' onClick={onShare}>Abrir venta vinculada</Button>
    </div>}
    <details class='w-full'>
      <summary class='cursor-pointer text-sm font-semibold'>Conexión · {peer.name}</summary>
      <div class='flex flex-col gap-4 text-center items-center pt-3'>
        <Icon class='size-10 text-accent'><IconConnection /></Icon>
        <div class='w-full divide-y divide-base-content/10'>
          {link.getAllDevices().map(device => <div class='flex justify-between py-3 text-sm' key={device.id}>
            <strong>{device.name}{device.id !== peer.id && ' (vos)'}</strong>
            <span class='text-base-content/70'>{device.role === 'host' ? 'Anfitrión' : 'Huésped'}</span>
          </div>)}
        </div>
        <Button color='accent' width='block' disabled={busy} onClick={() => run('ping')}>Enviar señal</Button>
        <div class='text-sm min-h-11' role='status'>
          <p>Señales recibidas · {received}</p>
          <p class='text-accent'>{message}</p>
        </div>
      </div>
    </details>
    <Button fill='ghost' disabled={busy} onClick={() => run('leave')}>Desvincular</Button>
  </>
}

export function ZenithLinkUI () {
  const [sharing, setSharing] = useState(false)
  const [selected, setSelected] = useState<LinkRole>('host')
  const [token, setToken] = useState<string>()
  const [status, setStatus] = useState(link.getStatus())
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
      if (other) setToken(undefined)
    })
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

  if (sharing) return <Suspense fallback={<p class='p-4'>Abriendo venta…</p>}><Workspace /></Suspense>

  const online = status === 'connected' || status === 'waiting'
  return <section class='mx-auto w-full max-w-lg flex flex-col gap-4 p-4 min-w-0 h-fit'>
    {!peer && <fieldset disabled={changing || !online} class='min-w-0'>
      <Tabs key={selected} id='link' class='tabs-lift w-full *:flex-1 *:font-bold *:uppercase *:tracking-widest'
        setter={switchRole}
        tabs={[
          { id: 'host', label: 'Anfitrión', default: selected === 'host' },
          { id: 'guest', label: 'Huésped', default: selected === 'guest' }
        ]}
      />
    </fieldset>}
    <div class='bg-base-100 border border-base-content/15 rounded-xl p-5 flex flex-col gap-5'>
      <p role='status' class='flex gap-2 justify-center items-center text-sm font-semibold'>
        <span class={`size-2 rounded-full ${online ? 'bg-success' : 'bg-warning'}`} />
        {statusText[status]}
      </p>
      {online && !changing && (peer
        ? <LinkedPanel key={peer.id} peer={peer} onShare={() => {
          document.documentElement.dataset.sidebar = 'false'
          setSharing(true)
        }} />
        : selected === 'host' ? <HostPanel /> : <GuestPanel token={token} />)}
      {status === 'disconnected' && <Button onClick={() => link.connect()}>Reconectar</Button>}
    </div>
  </section>
}
