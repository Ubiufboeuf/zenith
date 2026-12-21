import type { ScannerController } from '@/hooks/scanner/useBarcodeScanner'
import { Glyph } from '../ScannerControls'

interface Props {
  scanner: ScannerController
  hasLens: boolean
  onClose: () => void
}

export function ScannerHeader ({ scanner, hasLens: lens, onClose }: Props) {
  const { photo, restart, reading, adjusting, visual, changeMode, torch, live, lit, toggleTorch } = scanner

  return (
    <header class='sc-head'>
      <button type='button' title='Volver' aria-label='Volver' onClick={photo ? restart : onClose}><Glyph name='back' /></button>
      {lens ? <div class='sc-modes' role='group' aria-label='Modo de cámara'>
        {['Escáner', 'Lens'].map((name, i) => <button type='button' key={name} disabled={reading || adjusting} aria-pressed={visual === !!i}
          onClick={() => changeMode(!!i)}>
          <Glyph name={i ? 'lens' : 'scan'} />{name}
        </button>)}
      </div> : <h1>Escanear código</h1>}
      <div class='sc-head-end'>
        {photo && <button type='button' aria-label='Cerrar' onClick={onClose}><Glyph name='close' /></button>}
        {!photo && torch && live && <button type='button' title='Linterna' aria-label='Linterna' aria-pressed={lit} disabled={adjusting} onClick={toggleTorch}><Glyph name='light' /></button>}
      </div>
    </header>
  )
}
