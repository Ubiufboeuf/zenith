import { useState } from 'preact/hooks'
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

export function usePhotoSender () {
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
  return { busy, message, send }
}
