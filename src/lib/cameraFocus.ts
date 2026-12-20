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
  focusDistance?: number
}

interface FocusRange { min: number, max: number, step?: number }

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Comparar el contraste local de la misma zona a distintas distancias.
export function sharpness (pixels: Uint8ClampedArray, width: number) {
  let sum = 0
  const stride = width * 4
  for (let i = stride + 4; i < pixels.length - stride - 4; i += 4) {
    const x = i % stride
    if (!x || x === stride - 4) continue
    const j = i + 1
    const edge = 4 * pixels[j] - pixels[j - 4] - pixels[j + 4] - pixels[j - stride] - pixels[j + stride]
    sum += edge * edge
  }
  return sum / (pixels.length / 4)
}

export function localContrast (video: HTMLVideoElement, point: Point) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 80
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  return () => {
    if (!ctx || video.readyState < 2) return 0
    const w = video.videoWidth
    const h = video.videoHeight
    const side = Math.min(w, h, 112)
    const x = Math.max(0, Math.min(w - side, point.x * w - side / 2))
    const y = Math.max(0, Math.min(h - side, point.y * h - side / 2))
    ctx.drawImage(video, x, y, side, side, 0, 0, 80, 80)
    return sharpness(ctx.getImageData(0, 0, 80, 80).data, 80)
  }
}

export async function focusCamera (track: MediaStreamTrack, point: Point, lit: boolean, measure?: () => number) {
  const caps = track.getCapabilities?.() as { focusMode?: string[], focusDistance?: FocusRange } | undefined
  const modes = caps?.focusMode ?? []
  const settings = () => track.getSettings() as CameraOptions
  const auto = modes.includes('continuous') ? 'continuous' : modes.includes('single-shot') ? 'single-shot' : undefined
  const initial = settings()
  const apply = (options: CameraOptions) => track.applyConstraints({
    advanced: [{ ...options, ...(lit && { torch: true }) } as MediaTrackConstraintSet]
  })
  const confirmed = () => {
    const p = settings().pointsOfInterest?.[0]
    return p && Math.abs(p.x - point.x) < .02 && Math.abs(p.y - point.y) < .02
  }

  const attempts: CameraOptions[] = []
  if (modes.includes('single-shot')) attempts.push({ focusMode: 'single-shot' })
  if (modes.includes('continuous')) attempts.push({ focusMode: 'continuous' })
  attempts.push({})
  for (const options of attempts) {
    if (track.readyState === 'ended') return 'unavailable'
    try {
      await apply({ ...options, pointsOfInterest: [point] })
      if (confirmed()) return 'point'
      await wait(100)
      if (confirmed()) return 'point'
    } catch { /* Probar el punto sin la restricción de modo. */ }
  }

  const range = caps?.focusDistance
  if (measure && modes.includes('manual') && range && range.max > range.min && (auto || initial.focusDistance !== undefined)) {
    const { min, max } = range
    const step = range.step && range.step > 0 ? range.step : (max - min) / 100
    const setDistance = async (distance: number) => {
      if (track.readyState === 'ended') throw new Error('Cámara cerrada')
      await apply({ focusMode: 'manual', focusDistance: distance })
      await wait(145)
      const current = settings()
      if (current.focusMode !== 'manual' || current.focusDistance == null ||
        Math.abs(current.focusDistance - distance) > step * .51) throw new Error('Distancia sin confirmar')
    }
    try {
      const baseline = measure()
      let best = baseline * 1.08
      let selected: number | undefined
      const samples = new Set<number>()
      for (let i = 0; i <= 4; i++) {
        samples.add(min + Math.floor((max - min) * i / (4 * step)) * step)
      }
      for (const distance of samples) {
        await setDistance(distance)
        const score = measure()
        if (score > best) { best = score; selected = distance }
      }
      if (selected !== undefined) {
        await setDistance(selected)
        if (measure() > baseline) return 'manual'
      }
    } catch { /* Recuperar el modo anterior si el control manual falla. */ }
  }

  if (track.readyState === 'ended') return 'unavailable'
  if (auto) {
    try {
      await apply({ focusMode: auto, pointsOfInterest: [point] })
      if (confirmed()) return 'point'
    } catch {
      await apply({ focusMode: auto })
    }
    if (settings().focusMode !== auto) await apply({ focusMode: auto })
    if (settings().focusMode === auto) return 'auto'
  } else if (initial.focusMode === 'manual') {
    await apply({ focusMode: 'manual', focusDistance: initial.focusDistance })
  }
  return 'unavailable'
}
