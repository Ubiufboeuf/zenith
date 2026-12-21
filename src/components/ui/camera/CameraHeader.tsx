import type { CameraController } from '@/hooks/camera/useCamera'
import type { CameraMode } from '@/types/cameraTypes'
import { Glyph } from './CameraControls'

const modes = [
  { id: 'scanner', label: 'Escáner', icon: 'scan' },
  { id: 'lens', label: 'Lens', icon: 'lens' }
] as const satisfies readonly {
  id: CameraMode
  label: string
  icon: 'scan' | 'lens'
}[]

interface Props {
  scanner: CameraController
  hasLens: boolean
  onClose: () => void
}

export function CameraHeader ({ scanner, hasLens, onClose }: Props) {
  const { photo, restart, reading, adjusting, mode, changeMode, torch, live, lit, toggleTorch } = scanner

  return (
    <header class='sc-head'>
      <button
        type='button'
        title='Volver'
        aria-label='Volver'
        onClick={photo ? restart : onClose}
      >
        <Glyph name='back' />
      </button>

      { hasLens ? (
        <div class='sc-modes' role='group' aria-label='Modo de cámara'>
          { modes.map(item => (
            <button
              type='button'
              key={item.id}
              disabled={reading || adjusting}
              aria-pressed={mode === item.id}
              onClick={() => changeMode(item.id)}
            >
              <Glyph name={item.icon} />
              {item.label}
            </button>
          )) }
        </div>
      ) : (
        <h1>Escanear código</h1>
      ) }

      <div class='sc-head-end'>
        { photo && (
          <button type='button' aria-label='Cerrar' onClick={onClose}>
            <Glyph name='close' />
          </button>
        ) }

        { !photo && torch && live && (
          <button
            type='button'
            title='Linterna'
            aria-label='Linterna'
            aria-pressed={lit}
            disabled={adjusting}
            onClick={toggleTorch}
          >
            <Glyph name='light' />
          </button>
        ) }
      </div>
    </header>
  )
}
