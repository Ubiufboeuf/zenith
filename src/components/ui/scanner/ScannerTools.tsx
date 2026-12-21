import type { ScannerController } from '@/hooks/scanner/useBarcodeScanner'
import { Glyph } from '../ScannerControls'

export function ScannerTools ({ scanner, continuous }: { scanner: ScannerController, continuous?: boolean }) {
  const { visual, live, paused, togglePause, inactive, reading, focusLimited, selectFile, adjusting, capture } = scanner

  return (
    <div class='sc-tools'>
      {visual && !continuous && live && <button type='button' onClick={togglePause}>
        <Glyph name={paused ? 'play' : 'pause'} />{paused ? 'Continuar' : 'Pausar'}</button>}
      <label title='Usar cámara del celular' data-off={!!inactive || reading}>
        <Glyph name='camera' />{focusLimited ? 'Cámara nativa' : 'Cámara'}
        <input type='file' accept='image/*' capture='environment' aria-label='Usar cámara del celular' disabled={inactive || reading} onChange={selectFile} />
      </label>
      {visual && live && <button type='button' class='sc-shutter' aria-label='Tomar foto' title='Tomar foto' disabled={inactive || adjusting} onClick={capture}><i /></button>}
      <label data-off={!!inactive || reading}><Glyph name='gallery' />Galería
        <input type='file' accept='image/*' aria-label='Elegir foto' disabled={inactive || reading} onChange={selectFile} />
      </label>
    </div>
  )
}
