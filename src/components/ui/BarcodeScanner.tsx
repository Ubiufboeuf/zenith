import { createPortal, lazy, Suspense } from 'preact/compat'
import { useBarcodeScanner } from '@/hooks/scanner/useBarcodeScanner'
import type { BarcodeScannerProps } from '@/types/scannerTypes'
import { ScannerHeader } from './scanner/ScannerHeader'
import { ScannerViewport } from './scanner/ScannerViewport'
import { ScannerTools } from './scanner/ScannerTools'
import './Scanner.css'

const ProductLens = lazy(async () => ({ default: (await import('../products/ProductLens')).ProductLens }))

export function BarcodeScanner (props: BarcodeScannerProps) {
  const { onClose, feedback, continuous, lens, children } = props
  const scanner = useBarcodeScanner(props)
  const { shell, visual, photo, nativePhoto, inactive, restart, stopLens, live, fileMessage, reading, videoRef, capture, adjusting } = scanner
  const hint = visual ? 'Centrá el producto en el recuadro' : 'Alineá el código dentro del marco'

  return createPortal(
    <dialog ref={shell} aria-label='Cámara de Zenith' class='sc-shell' data-visual={visual} data-photo={!!photo} onCancel={onClose}
      onKeyDown={e => e.stopPropagation()} onKeyUp={e => e.stopPropagation()}
      onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault()
        if (!photo && e.dataTransfer?.files[0]) void nativePhoto(e.dataTransfer.files[0])
      }}>
      <ScannerHeader scanner={scanner} hasLens={!!lens} onClose={onClose} />
      <div class='sc-board'>
        {photo && lens ? <div class='sc-review'>
          <Suspense fallback={<span role='status'>Abriendo imagen…</span>}>
            <ProductLens {...lens} photo={photo} retry={restart} close={stopLens} disabled={inactive || lens.disabled} />
          </Suspense>
        </div> : <ScannerViewport scanner={scanner} feedback={feedback} />}
        <div class='sc-panel'>
          {!photo && <div class='sc-info'>
            <div class='sc-intro'>
              <b>{live ? hint : 'También podés usar una foto'}</b>
              <span>{visual ? 'Lens envía imágenes a Aegis mientras está activo.' : 'Códigos de barras y QR · Lectura local'}</span>
            </div>
            {fileMessage && !reading && <p class='sc-warning' role='alert'>{fileMessage}</p>}
            {visual && live && lens && videoRef.current && <Suspense fallback={<span>Iniciando Lens…</span>}>
              <ProductLens {...lens} video={videoRef.current} close={stopLens} retry={capture} disabled={inactive || adjusting || lens.disabled} />
            </Suspense>}
          </div>}
          {continuous && children}
          {!photo && <ScannerTools scanner={scanner} continuous={continuous} />}
        </div>
      </div>
    </dialog>, document.body
  )
}
