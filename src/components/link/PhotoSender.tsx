import { useMobileStore } from '@/stores/mobileStore'
import { usePhotoSender } from '@/hooks/link/usePhotoSender'

export function PhotoSender () {
  const mobile = useMobileStore(state => state.isMobile)
  const { busy, message, send } = usePhotoSender()

  return <div class='flex flex-col gap-2'>
    <label class='btn btn-accent'>{mobile ? 'Enviar foto al producto' : 'Elegir imagen del equipo'}
      <input type='file' hidden disabled={busy} accept='image/*' capture={mobile ? 'environment' : undefined} onChange={e => {
        const file = e.currentTarget.files?.[0]
        e.currentTarget.value = ''
        if (file) void send(file)
      }} />
    </label>
    {message && <small role='status'>{message}</small>}
  </div>
}
