export interface LastReading {
  value: string
  time: number
}

export const SCAN_REPEAT_DELAY = 1600

// A repeated detection extends the cooldown until the code leaves the camera.
export function acceptContinuousRead (last: LastReading, value: string, now: number, blocked?: boolean) {
  const same = last.value === value
  const duplicate = same && now - last.time < SCAN_REPEAT_DELAY

  if (same) last.time = now
  if (duplicate || blocked) return false

  last.value = value
  last.time = now
  return true
}

export function cameraErrorMessage (cause: unknown) {
  const name = cause instanceof Error ? cause.name : ''

  return name === 'NotAllowedError'
    ? 'Permite el acceso a la cámara para escanear productos.'
    : name === 'NotFoundError'
      ? 'No se encontró una cámara disponible.'
      : name === 'NotReadableError'
        ? 'No se pudo acceder a la cámara. Comprueba que no esté en uso.'
        : cause instanceof Error
          ? cause.message
          : 'No se pudo iniciar la cámara.'
}
