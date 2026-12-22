import { useSettings } from '@/stores/settingsStore'
import { useEffect, useRef, useState } from 'preact/hooks'
import { cameraPoint, focusCamera, localContrast } from '@/lib/cameraFocus'
import type { IScannerControls } from '@zxing/browser'
import type { CameraProps, CameraStatus, CameraMode } from '@/types/cameraTypes'
import { captureSquareFrame, readCodeFromImage } from '@/lib/scanner/frame'
import { acceptContinuousRead, cameraErrorMessage } from '@/lib/scanner/reading'
import type { RefObject } from 'preact'

export function useCamera ({ onScan, onClose, continuous, blocked, lens }: CameraProps, dialogRef: RefObject<HTMLDialogElement>) {
  const [mode, setMode] = useState<CameraMode>(() => lens && !lens.disabled ? useSettings.getState().camera : 'scanner')
  const visual = mode === 'lens'
  const [front, setFront] = useState(() => useSettings.getState().front)
  const [multiple, setMultiple] = useState(false)
  const [paused, setPaused] = useState(false)
  const inactive = blocked || (visual && (paused || lens?.disabled))
  const [photo, setPhoto] = useState<Blob | HTMLCanvasElement>()

  useEffect(() => {
    const hide = () => {
      if (!photo) setAttempt(value => value + 1)
    }

    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [photo])

  useEffect(() => {
    if (photo || inactive || reading) return
    function paste (event: ClipboardEvent) {
      const file = event.clipboardData?.files[0]
      if (file?.type.startsWith('image/')) {
        event.preventDefault()
        void nativePhoto(file)
      }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  })

  function capture () {
    const video = videoRef.current
    if (!video?.videoWidth || !video.videoHeight) return
    setPhoto(captureSquareFrame(video, 960))
  }

  const [focus, setFocus] = useState<{ x: number, y: number }>()
  const focusing = useRef(false)
  const [adjusting, setAdjusting] = useState(false)
  const [manual, setManual] = useState(false)
  const [focusLimited, setFocusLimited] = useState(false)
  const [fileMessage, setFileMessage] = useState('')
  const [fileCode, setFileCode] = useState(false)
  const [reading, setReading] = useState(false)

  async function nativePhoto (file: File) {
    if (inactive || reading) return
    if (visual) { setPhoto(file); return }
    setReading(true)
    setFileMessage('Leyendo código…')
    try {
      const value = await readCodeFromImage(file)
      if (!value) throw new Error()
      setFileMessage('')
      if (!dialogRef.current?.open || blockedRef.current) return
      if (!continuous) { setFileCode(true); setCode(value); setStatus('detected') }
      lastRead.current = { value, time: performance.now() }
      onScanRef.current(value)
    } catch { setFileMessage('No se pudo leer el código. Probá con otra foto.') }
    finally { setReading(false) }
  }
  const [torch, setTorch] = useState(false)
  const [lit, setLit] = useState(false)
  const blockedRef = useRef(blocked)
  blockedRef.current = inactive
  const videoRef = useRef<HTMLVideoElement>(null)
  const lastRead = useRef({ value: '', time: 0 })
  const onScanRef = useRef(onScan)
  onScanRef.current = onScan

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<CameraStatus>('loading')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')

  useEffect(() => {
    if (!focus || adjusting) return
    const timeout = setTimeout(() => setFocus(undefined), 1100)
    return () => clearTimeout(timeout)
  }, [focus, adjusting])

  async function focusAt (event: MouseEvent) {
    const video = videoRef.current
    const track = (video?.srcObject as MediaStream | null)?.getVideoTracks()[0]
    if (!video?.videoWidth || !video.videoHeight || !track || inactive || focusing.current || status !== 'scanning') return
    const rect = video.getBoundingClientRect()
    const tap = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const point = cameraPoint(tap, rect.width, rect.height, video.videoWidth, video.videoHeight)
    focusing.current = true
    setAdjusting(true)
    setFocus(tap)
    try {
      const result = await focusCamera(track, point, lit, localContrast(video, point))
      if (track.readyState !== 'live') return
      setManual(result === 'manual')
      setFocusLimited(result === 'auto' || result === 'unavailable')
      if (result === 'point' || result === 'manual') setFocus({ ...tap })
      else setFocus(undefined)
    } catch {
      if (track.readyState === 'live') { setFocusLimited(true); setFocus(undefined) }
    } finally {
      setAdjusting(false)
      focusing.current = false
    }
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video || photo || reading || fileCode || document.hidden) return

    let disposed = false
    let detected = false
    let stream: MediaStream | undefined
    let controls: IScannerControls | undefined
    let stopped = false

    function stop () {
      if (controls && !stopped) {
        stopped = true
        void Promise.resolve()
          .then(() => controls?.stop())
          .catch(() => {})
      }

      stream?.getTracks().forEach((track) => track.stop())
    }

    async function start () {
      setFocus(undefined)
      setTorch(false)
      setManual(false)
      setStatus('loading')
      setError('')
      setCode('')

      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error('La cámara requiere HTTPS y un navegador compatible.')
        }

        const readerModule = visual ? undefined : await import('@zxing/browser')
        if (disposed) return

        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: front ? 'user' : 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        })

        if (disposed) {
          stop()
          return
        }

        void navigator.mediaDevices.enumerateDevices?.().then(devices => {
          if (!disposed) setMultiple(devices.filter(device => device.kind === 'videoinput').length > 1)
        }).catch(() => {})
        const track = stream.getVideoTracks()[0]
        setTorch(!!(track?.getCapabilities?.() as { torch?: boolean })?.torch)
        setLit(false)
        if (!readerModule) {
          video!.srcObject = stream
          await video!.play()
          if (!disposed) setStatus('scanning')
          return
        }
        const reader = new readerModule.BrowserMultiFormatReader()

        controls = await reader.decodeFromStream(
          stream,
          video!,
          (result, _, currentControls) => {
            if (disposed || detected || focusing.current || !result) return

            const value = result.getText()
            if (!value) return

            if (continuous) {
              if (acceptContinuousRead(lastRead.current, value, performance.now(), blockedRef.current)) onScanRef.current(value)
              return
            }
            detected = true
            controls = currentControls
            stop()
            setCode(value)
            setStatus('detected')
            onScanRef.current(value)
          }
        )

        if (disposed || detected) {
          stop()
          return
        }

        setStatus('scanning')
      } catch (cause) {
        stop()
        if (disposed || detected) return

        setError(cameraErrorMessage(cause))
        setStatus('error')
      }
    }

    void start()

    return () => {
      disposed = true
      stop()
    }
  }, [attempt, continuous, visual, photo, reading, fileCode, front])

  const live = status === 'scanning' && !reading && !document.hidden
  const stopLens = () => {
    if (continuous) setPhoto(undefined)
    else onClose()
  }
  function selectFile (e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) void nativePhoto(file)
  }
  function restart () {
    setFileCode(false)
    setFileMessage('')
    setFocusLimited(false)
    setPhoto(undefined)
    setStatus('loading')
    setAttempt(n => n + 1)
  }

  function changeMode (next: CameraMode) {
    if (mode === next || (next === 'lens' && !lens)) return

    setPaused(false)
    setMode(next)
    restart()
  }

  function switchCamera () {
    setFront(value => !value)
    restart()
  }

  async function toggleTorch () {
    const stream = videoRef.current?.srcObject as MediaStream
    try {
      const track = stream.getVideoTracks()[0]
      const previous = track.getConstraints().advanced?.[0]
      await track.applyConstraints({ advanced: [{ ...previous, torch: !lit } as MediaTrackConstraintSet] })
      setLit(!lit)
    } catch { setTorch(false) }
  }

  return {
    videoRef, mode, photo, inactive, reading, adjusting, status, error, code,
    live, torch, lit, multiple, focus, manual, focusLimited, fileMessage, paused,
    restart, stopLens, selectFile, nativePhoto, focusAt, capture, changeMode,
    switchCamera, toggleTorch, togglePause: () => setPaused(!paused)
  }
}

export type CameraController = ReturnType<typeof useCamera>
