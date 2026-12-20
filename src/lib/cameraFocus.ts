interface Point {
  x: number
  y: number
}

// El visor recorta el video con object-fit: cover, centrado en ambos ejes.
export function cameraPoint (point: Point, width: number, height: number, videoWidth: number, videoHeight: number): Point {
  const scale = Math.max(width / videoWidth, height / videoHeight)
  const clamp = (value: number) => Math.min(1, Math.max(0, value))
  return {
    x: clamp(0.5 + (point.x - width / 2) / (videoWidth * scale)),
    y: clamp(0.5 + (point.y - height / 2) / (videoHeight * scale))
  }
}

interface CameraOptions {
  focusMode?: string
  pointsOfInterest?: Point[]
  torch?: boolean
}

export async function focusCamera (track: MediaStreamTrack, point: Point, supportsPoints: boolean, lit: boolean) {
  const caps = track.getCapabilities?.() as { focusMode?: string[] } | undefined
  const modes = caps?.focusMode ?? []
  const settings = () => track.getSettings() as CameraOptions
  const focusMode = modes.includes('continuous') ? 'continuous' : modes.includes('single-shot') ? 'single-shot' : undefined
  const apply = (options: CameraOptions) => track.applyConstraints({
    advanced: [{ ...options, ...(lit && { torch: true }) } as MediaTrackConstraintSet]
  })

  if (supportsPoints || settings().pointsOfInterest) {
    try {
      await apply({ pointsOfInterest: [point], ...(focusMode && { focusMode }) })
      // Algunos navegadores omiten restricciones opcionales sin rechazar la promesa.
      const applied = settings().pointsOfInterest?.[0]
      if (applied && Math.abs(applied.x - point.x) < 0.02 && Math.abs(applied.y - point.y) < 0.02) return 'point'
      if (settings().focusMode === 'continuous') return 'auto'
    } catch { /* Intentar el enfoque automático sin punto. */ }
  }

  if (focusMode) {
    await apply({ focusMode })
    if (settings().focusMode === focusMode) return 'auto'
  }
  return 'unavailable'
}
