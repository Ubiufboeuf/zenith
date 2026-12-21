import { lazy, Suspense } from 'preact/compat'
import { useLayoutEffect } from 'preact/hooks'
import type { RefObject } from 'preact'
import { useCamera } from '@/hooks/camera/useCamera'
import type { CameraProps } from '@/types/cameraTypes'
import { CameraHeader } from './CameraHeader'
import { CameraViewport } from './CameraViewport'
import { CameraTools } from './CameraTools'

const ProductLens = lazy(async () => ({
  default: (await import('../../products/ProductLens')).ProductLens
}))

interface CameraContentProps extends CameraProps {
  dialogRef: RefObject<HTMLDialogElement>
}

export function CameraContent ({ dialogRef, ...props }: CameraContentProps) {
  const { onClose, feedback, continuous, lens, children } = props
  const scanner = useCamera(props, dialogRef)

  const { mode, photo, nativePhoto, inactive, restart, stopLens, live, fileMessage, reading, videoRef, capture, adjusting } = scanner

  const visual = mode === 'lens'
  const hint = visual
    ? 'Centrá el producto en el recuadro'
    : 'Alineá el código dentro del marco'

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    dialog.dataset.mode = mode
    dialog.dataset.photo = String(!!photo)

    return () => {
      delete dialog.dataset.mode
      delete dialog.dataset.photo
    }
  }, [mode, photo])

  return (
    <>
      <CameraHeader
        scanner={scanner}
        hasLens={!!lens}
        onClose={onClose}
      />

      <div
        class='sc-board'
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault()

          if (!photo && event.dataTransfer?.files[0]) {
            void nativePhoto(event.dataTransfer.files[0])
          }
        }}
      >
        { photo && lens ? (
          <div class='sc-review'>
            <Suspense fallback={<span role='status'>Abriendo imagen…</span>}>
              <ProductLens
                {...lens}
                photo={photo}
                retry={restart}
                close={stopLens}
                disabled={inactive || lens.disabled}
              />
            </Suspense>
          </div>
        ) : (
          <CameraViewport
            scanner={scanner}
            feedback={feedback}
          />
        ) }

        <div class='sc-panel'>
          { !photo && (
            <div class='sc-info'>
              <div class='sc-intro'>
                <b>{live ? hint : 'También podés usar una foto'}</b>

                <span>
                  {visual
                    ? 'Lens envía imágenes a Aegis mientras está activo.'
                    : 'Códigos de barras y QR · Lectura local'}
                </span>
              </div>

              { fileMessage && !reading && (
                <p class='sc-warning' role='alert'>{fileMessage}</p>
              ) }

              { visual && live && lens && videoRef.current && (
                <Suspense fallback={<span>Iniciando Lens…</span>}>
                  <ProductLens
                    {...lens}
                    video={videoRef.current}
                    close={stopLens}
                    retry={capture}
                    disabled={inactive || adjusting || lens.disabled}
                  />
                </Suspense>
              ) }
            </div>
          ) }

          { continuous && children }

          { !photo && (
            <CameraTools
              scanner={scanner}
              continuous={continuous}
            />
          ) }
        </div>
      </div>
    </>
  )
}
