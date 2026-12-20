import { useEffect, useState } from 'preact/hooks'
import { Button } from '../ui/Button'
import { Progress } from '../ui/Progress'
import { link } from '@/models/link'
import type { LinkInvitation, LinkStatus } from '@/types/linkTypes'

export const statusText: Record<LinkStatus, string> = {
  disconnected: 'Sin conexión',
  connecting: 'Conectando con Aegis',
  reconnecting: 'Reconectando con Aegis',
  connected: 'Aegis conectado',
  waiting: 'Esperando un huésped'
}

export function errorMessage (error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo completar la operación.'
}

export function HostPanel () {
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
    <div class='w-52 max-w-full aspect-square max-sm:w-[min(50vw,28dvh)] grid place-items-center bg-base-200 rounded-xl'>
      {qr ? <img class='size-full rounded-xl' src={qr} alt='QR de vinculación' /> : !error && <span class='loading loading-spinner' />}
    </div>
    {invitation && <div class='flex flex-col items-center gap-2'>
      <div class='otp otp-joined sm:otp-lg *:flex *:items-center *:justify-center *:font-bold' aria-label='Código de vinculación'>
        {Array.from(invitation.code, (digit, i) => <span key={i}>{digit}</span>)}
      </div>
      <Progress progress={`${Math.min(100, seconds * 1000 / invitation.ttlMs * 100)}%`} class='w-full h-1 bg-base-300 text-accent rounded-full' />
      <small class='tabular-nums text-base-content/65'>Se renueva en {seconds} s</small>
    </div>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    <Button size='sm' fill='ghost' disabled={!invitation && !error} onClick={() => setRefresh(n => n + 1)}>Renovar código</Button>
  </div>
}
