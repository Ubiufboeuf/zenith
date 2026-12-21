import { Button } from '../ui/Button'
import { Progress } from '../ui/Progress'
import { useLinkInvitation } from '@/hooks/link/useLinkInvitation'

export { statusText, errorMessage } from '@/lib/link/presentation'

export function HostPanel () {
  const { invitation, qr, seconds, error, renew } = useLinkInvitation()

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
    <Button size='sm' fill='ghost' disabled={!invitation && !error} onClick={renew}>Renovar código</Button>
  </div>
}
