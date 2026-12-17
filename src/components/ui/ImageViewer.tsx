import { useEffect, useRef, useState } from 'preact/hooks'
import { LoadingSpinner } from './LoadingSpinner'
import { Icon } from './Icon'
import { IconX } from './Icons'
import { Keybinds } from './Keybinds'

interface Props {
  src: string
  alt: string
  onClose: () => void
}

export function ImageViewer ({ src, alt, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      class='fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none bg-black/30 backdrop:bg-transparent open:flex items-center justify-center outline-none'
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          ref.current?.close()
        }
      }}
      aria-label='Vista ampliada de imagen'
    >
      <Keybinds keys='Escape' onBind={() => ref.current?.close()} hidden />
      <button
        type='button'
        aria-label='Cerrar imagen'
        class='btn btn-circle btn-sm absolute top-4 right-4 z-10'
        onClick={() => ref.current?.close()}
      >
        <Icon class='size-5'><IconX /></Icon>
      </button>

      {loading && <LoadingSpinner />}

      {failed && (
        <span class='text-sm text-white'>
          No se pudo cargar la imagen
        </span>
      )}

      <img
        src={src}
        alt={alt}
        decoding='async'
        draggable={false}
        class={`max-w-[95vw] max-h-[90dvh] object-contain rounded-lg ${loading || failed ? 'hidden' : ''}`}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false)
          setFailed(true)
        }}
      />
    </dialog>
  )
}
