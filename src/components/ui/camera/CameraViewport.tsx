import type { CameraController } from '@/hooks/camera/useCamera'
import { Glyph } from '../camera/CameraControls'

export function CameraViewport ({ scanner, feedback }: { scanner: CameraController, feedback?: string }) {
  const { videoRef, focusAt, live, mode, adjusting, inactive, multiple, switchCamera, focus, manual, restart, status, reading, code, error } = scanner

  const visual = mode === 'lens'
  const stopped = status === 'detected' || status === 'error'

  return (
    <div class='sc-stage'>
      <div class='sc-view'>
        <video ref={videoRef} muted playsInline autoPlay onClick={focusAt} aria-label='Vista previa de la cámara' />
        {live && <>
          <div class='sc-guides'><i /><i /><i /><i />{!visual && <span />}</div>
          <div class='sc-badge' data-blocked={!!inactive}>{adjusting ? 'Enfocando…' : inactive ? 'En espera' : visual ? 'Lens en vivo' : 'Escaneando'}</div>
          {multiple && <button type='button' class='sc-swap' title='Cambiar cámara' aria-label='Cambiar cámara' disabled={adjusting}
            onClick={switchCamera}><Glyph name='swap' /></button>}
          {focus && <span class='sc-focus' style={{ left: focus.x, top: focus.y }} />}
          {manual && !adjusting && <button type='button' class='sc-auto' onClick={restart}>Enfoque automático</button>}
        </>}
        {!live && <div class='sc-empty' role='status'>
          <Glyph name={status === 'detected' ? 'scan' : 'camera'} />
          {reading ? 'Leyendo código…' : status === 'loading' ? 'Iniciando cámara…' : <>
            <b>{status === 'error' ? 'Cámara no disponible' : code}</b>
            <span>{status === 'error' ? error : feedback || 'Código detectado'}</span>
            {stopped && <button type='button' onClick={restart}><Glyph name='retry' />{status === 'error' ? 'Reintentar' : 'Escanear otro código'}</button>}
          </>}
        </div>}
      </div>
    </div>
  )
}
