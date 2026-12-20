import { expect, test } from 'bun:test'
import { cameraPoint, focusCamera } from '@/lib/cameraFocus'

test('El punto de enfoque compensa el recorte horizontal y vertical del visor', () => {
  expect(cameraPoint({ x: 0, y: 50 }, 100, 100, 640, 480)).toEqual({ x: 0.125, y: 0.5 })
  expect(cameraPoint({ x: 50, y: 100 }, 100, 100, 480, 640)).toEqual({ x: 0.5, y: 0.875 })
  expect(cameraPoint({ x: 50, y: 50 }, 100, 100, 1920, 1080)).toEqual({ x: 0.5, y: 0.5 })
})

test('Al tocar conserva la linterna y comprueba si el navegador aceptó el punto', async () => {
  const point = { x: 0.3, y: 0.75 }
  let settings = {}
  const track = {
    getCapabilities: () => ({ focusMode: ['continuous'] }),
    getSettings: () => settings,
    applyConstraints: async ({ advanced }: MediaTrackConstraints) => { settings = advanced![0] }
  } as unknown as MediaStreamTrack
  expect(await focusCamera(track, point, true, true)).toBe('point')
  expect(settings).toEqual({ focusMode: 'continuous', pointsOfInterest: [point], torch: true })
  track.applyConstraints = async () => { settings = { focusMode: 'continuous' } }
  expect(await focusCamera(track, point, true, false)).toBe('auto')
  expect(await focusCamera(track, point, false, false)).toBe('auto')
  track.getCapabilities = () => ({})
  expect(await focusCamera(track, point, false, false)).toBe('unavailable')
})

test('Si la cámara rechaza el punto se intenta enfocar sin interrumpir la lectura', async () => {
  const track = {
    getCapabilities: () => ({ focusMode: ['single-shot'] }),
    getSettings: () => ({ focusMode: 'single-shot' }),
    applyConstraints: async ({ advanced }: MediaTrackConstraints) => {
      if ('pointsOfInterest' in advanced![0]) throw new Error('No disponible')
      expect(advanced![0]).toHaveProperty('focusMode', 'single-shot')
    }
  } as unknown as MediaStreamTrack
  expect(await focusCamera(track, { x: 0.2, y: 0.1 }, true, false)).toBe('auto')
})
