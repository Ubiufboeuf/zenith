import { useEffect, useState } from 'preact/hooks'
import { Tabs } from '../ui/Tabs'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconConnection, IconScan } from '../ui/Icons'
import { Progress } from '../ui/Progress'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { link } from '@/models/link'
import type { LinkDevice, LinkInvitation, LinkRole, LinkStatus } from '@/types/linkTypes'

const statusText: Record<LinkStatus, string> = {
  disconnected: 'Sin conexión',
  connecting: 'Conectando con Aegis',
  reconnecting: 'Reconectando con Aegis',
  connected: 'Aegis conectado',
  waiting: 'Esperando un huésped'
}

function readToken (text: string) {
  try {
    const url = new URL(text)
    if (url.pathname.replace(/\/$/, '') !== '/link') return
    return /^#join=([a-f0-9]{48})$/.exec(url.hash)?.[1]
  } catch {
    return
  }
}

function errorMessage (error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo completar la operación.'
}

function HostPanel () {
  const [invitation, setInvitation] = useState<LinkInvitation>()
  const [qr, setQR] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setInterval>
    setError('')
    setInvitation(undefined)
    setQR('')

    async function loadCodes () {
      if (!link.isHost()) await link.createSession()
      if (!active) return
      const next = await link.createInvitation()
      if (!active) return
      setInvitation(next)
      function tick () {
        const left = Math.ceil((next.expiresAt - Date.now()) / 1000)
        setSeconds(Math.max(0, left))
        if (left <= 0) setRefresh(value => value + 1)
      }
      tick()
      timer = setInterval(tick, 1000)
      const image = await link.generateQR(next)
      if (active) setQR(image)
    }

    void loadCodes().catch(error => {
      if (active) setError(errorMessage(error))
    })

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [refresh])

  return <div class='flex flex-col items-center gap-4 text-center'>
    <p class='text-sm text-base-content/70'>Escaneá el QR desde el otro dispositivo o ingresá el código en Huésped.</p>
    <div class='size-52 grid place-items-center bg-base-200 rounded-xl'>
      {qr ? <img class='size-full rounded-xl' src={qr} alt='QR de vinculación' /> : !error && <span class='loading loading-spinner' />}
    </div>
    {invitation && <div class='flex flex-col items-center gap-2'>
      <div class='otp otp-joined otp-lg *:flex *:items-center *:justify-center *:font-bold' aria-label='Código de vinculación'>
        {Array.from(invitation.code, (digit, i) => <span key={i}>{digit}</span>)}
      </div>
      <Progress progress={`${Math.min(100, seconds * 1000 / invitation.ttlMs * 100)}%`} class='w-full h-1 bg-base-300 text-accent rounded-full' />
      <small class='tabular-nums text-base-content/65'>Se renueva en {seconds} s</small>
    </div>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    <Button size='sm' fill='ghost' disabled={!invitation && !error} onClick={() => setRefresh(n => n + 1)}>Renovar código</Button>
  </div>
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

function LinkedPanel ({ peer }: { peer: LinkDevice }) {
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

  return <div class='flex flex-col gap-4 text-center items-center'>
    <Icon class='size-10 text-accent'><IconConnection /></Icon>
    <h2 class='font-semibold text-lg'>Dispositivos vinculados</h2>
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
    <Button fill='ghost' disabled={busy} onClick={() => run('leave')}>Desvincular</Button>
  </div>
}

export function ZenithLinkUI () {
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

  const online = status === 'connected' || status === 'waiting'
  return <section class='mx-auto w-full max-w-md flex flex-col gap-5'>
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
        ? <LinkedPanel peer={peer} />
        : selected === 'host' ? <HostPanel /> : <GuestPanel token={token} />)}
      {status === 'disconnected' && <Button onClick={() => link.connect()}>Reconectar</Button>}
    </div>
  </section>
}
