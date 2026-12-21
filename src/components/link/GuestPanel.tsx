import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconScan } from '../ui/Icons'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { useGuestInvitation } from '@/hooks/link/useGuestInvitation'

export function GuestPanel ({ token }: { token?: string }) {
  const { code, error, scanning, busy, join, scan, enterCode, setScanning } = useGuestInvitation()

  return <div class='flex flex-col items-center gap-5 text-center'>
    {token && <Button color='accent' width='block' disabled={busy} onClick={() => join(token)}>Aceptar invitación del QR</Button>}
    <p class='text-sm text-base-content/70'>Ingresá los seis dígitos que aparecen en el dispositivo anfitrión.</p>
    <label class='otp otp-joined sm:otp-lg cursor-text'>
      {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
      <input type='text' aria-label='Código del anfitrión' autoComplete='one-time-code' inputMode='numeric'
        value={code} disabled={busy} maxLength={6} pattern='[0-9]{6}' onInput={event => {
          const input = event.currentTarget
          input.value = input.value.replace(/\D/g, '')
          enterCode(input.value)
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
