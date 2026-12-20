import { useState } from 'preact/hooks'
import { useMobileStore } from '@/stores/mobileStore'
import { link } from '@/models/link'

async function resize (file: File) {
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  for (const quality of [0.86, 0.68, 0.45]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob && blob.size <= 650000) return blob.arrayBuffer()
  }
  throw new Error('Foto demasiado grande')
}

export function PhotoSender () {
  const mobile = useMobileStore(state => state.isMobile)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function send (file: File) {
    setBusy(true)
    setMessage('Esperando al anfitrión…')
    try {
      const accepted = await link.sendPhoto(await resize(file))
      setMessage(accepted ? 'Foto agregada al borrador' : 'Foto rechazada o sin confirmar')
    } catch {
      setMessage('No se pudo preparar la imagen.')
    } finally {
      setBusy(false)
    }
  }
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
