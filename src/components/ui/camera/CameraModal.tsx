import { useEffect, useRef, useState } from 'preact/hooks'
import { waterfall } from '@/models/emitter'
import { closeModal } from '@/stores/modalStore'
import { CameraContent } from './CameraContent'
import type { CameraProps } from '@/types/cameraTypes'
import '@/styles/camera.css'

interface CameraModalProps extends Omit<CameraProps, 'onClose'> {
  modal: string
  onOpen?: () => void
  onClose?: () => void
}

export function CameraModal ({ modal, onOpen, onClose, ...props }: CameraModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState(false)

  function close () {
    closeModal(modal)
  }

  useEffect(() => {
    return waterfall.on(`open-modal:${modal}`, () => {
      setActive(true)
      onOpen?.()
    })
  }, [modal, onOpen])

  return (
    <dialog
      ref={dialogRef}
      id={`${modal}-modal`}
      aria-label='Cámara de Zenith'
      class='sc-shell'
      onCancel={event => {
        if (event.target !== event.currentTarget) return

        event.preventDefault()
        close()
      }}
      onClose={() => {
        if (dialogRef.current?.open) return
        setActive(false)
        onClose?.()
      }}
      onKeyDown={event => event.stopPropagation()}
      onKeyUp={event => event.stopPropagation()}
    >
      { active && (
        <CameraContent
          {...props}
          dialogRef={dialogRef}
          onClose={close}
        />
      ) }
    </dialog>
  )
}
