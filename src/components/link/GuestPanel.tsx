import { Button } from '../ui/Button'
import { CameraModal } from '@/components/ui/camera/CameraModal'
import { closeModal, MODALS } from '@/stores/modalStore'
import { useGuestInvitation } from '@/hooks/link/useGuestInvitation'
import { CameraButton } from '../ui/camera/CameraButton'

export function GuestPanel ({ token }: { token?: string }) {
  const { code, error, busy, join, scan, enterCode } = useGuestInvitation()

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
    <CameraButton
      modal={MODALS.CAMERA_LINK_INVITATION}
      label='Escanear QR'
      class='btn-accent btn-soft'
      disabled={busy}
    />

    <CameraModal
      modal={MODALS.CAMERA_LINK_INVITATION}
      onScan={value => {
        closeModal(MODALS.CAMERA_LINK_INVITATION)
        scan(value)
      }}
    />
  </div>
}
