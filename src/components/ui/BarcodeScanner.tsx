import { createPortal, lazy, Suspense } from 'preact/compat'
import type { LensOptions } from '../products/ProductLens'
const ProductLens = lazy(async () => ({ default: (await import('../products/ProductLens')).ProductLens }))
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { cameraPoint, focusCamera, localContrast } from '@/lib/cameraFocus'
import { Glyph } from './ScannerControls'
import './Scanner.css'
import type { IScannerControls } from '@zxing/browser'

interface Props {
  onScan: (code: string) => void
  onClose: () => void
  feedback?: string
  continuous?: boolean
  blocked?: boolean
  lens?: LensOptions
  children?: ComponentChildren
}

type ScannerStatus = 'loading' | 'scanning' | 'detected' | 'error'

export function BarcodeScanner ({ onScan, onClose, feedback, continuous, blocked, lens, children }: Props) {
  const [visual, setVisual] = useState(false)
  const [front, setFront] = useState(false)
  const [multiple, setMultiple] = useState(false)
  const [paused, setPaused] = useState(false)
  const inactive = blocked || (visual && (paused || lens?.disabled))
  const [photo, setPhoto] = useState<Blob | HTMLCanvasElement>()
  const shell = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!shell.current?.open) shell.current?.showModal()
    const hide = () => { if (!photo) setAttempt(value => value + 1) }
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
    const side = Math.min(video.videoWidth, video.videoHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(side, 960)
    canvas.getContext('2d')!.drawImage(video, (video.videoWidth - side)/2, (video.videoHeight - side)/2, side, side, 0, 0, canvas.width, canvas.height)
    setPhoto(canvas)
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
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      const image = await createImageBitmap(file)
      try {
        const canvas = document.createElement('canvas')
        const scale = Math.min(1, 1920 / Math.max(image.width, image.height))
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
        const value = new BrowserMultiFormatReader().decodeFromCanvas(canvas).getText()
        if (!value) throw new Error()
        setFileMessage('')
        if (!shell.current?.isConnected || blockedRef.current) return
        if (!continuous) { setFileCode(true); setCode(value); setStatus('detected') }
        lastRead.current = { value, time: performance.now() }
        onScanRef.current(value)
      } finally { image.close() }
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
  const [status, setStatus] = useState<ScannerStatus>('loading')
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
              const now = performance.now()
              const duplicate = lastRead.current.value === value && now - lastRead.current.time < 1600
              if (lastRead.current.value === value) lastRead.current.time = now
              if (duplicate || blockedRef.current) return
              lastRead.current = { value, time: now }
              onScanRef.current(value)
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

        const name = cause instanceof Error ? cause.name : ''

        const message = name === 'NotAllowedError'
          ? 'Permite el acceso a la cámara para escanear productos.'
          : name === 'NotFoundError'
            ? 'No se encontró una cámara disponible.'
            : name === 'NotReadableError'
              ? 'No se pudo acceder a la cámara. Comprueba que no esté en uso.'
              : cause instanceof Error
                ? cause.message
                : 'No se pudo iniciar la cámara.'

        setError(message)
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

  const stopped = status === 'detected' || status === 'error'
  const hint = visual ? 'Centrá el producto en el recuadro' : 'Alineá el código dentro del marco'
  return createPortal(
    <dialog ref={shell} aria-label='Cámara de Zenith' class='sc-shell' data-visual={visual} data-photo={!!photo} onCancel={onClose}
      onKeyDown={e => e.stopPropagation()} onKeyUp={e => e.stopPropagation()}
      onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault()
        if (!photo && e.dataTransfer?.files[0]) void nativePhoto(e.dataTransfer.files[0])
      }}>
      <header class='sc-head'>
        <button type='button' title='Volver' aria-label='Volver' onClick={photo ? restart : onClose}><Glyph name='back' /></button>
        {lens ? <div class='sc-modes' role='group' aria-label='Modo de cámara'>
          {['Escáner', 'Lens'].map((name, i) => <button type='button' key={name} disabled={reading || adjusting} aria-pressed={visual === !!i}
            onClick={() => { if (visual !== !!i) { setPaused(false); setVisual(!!i); restart() } }}>
            <Glyph name={i ? 'lens' : 'scan'} />{name}
          </button>)}
        </div> : <h1>Escanear código</h1>}
        <div class='sc-head-end'>
          {photo && <button type='button' aria-label='Cerrar' onClick={onClose}><Glyph name='close' /></button>}
          {!photo && torch && live && <button type='button' title='Linterna' aria-label='Linterna' aria-pressed={lit} disabled={adjusting} onClick={async () => {
            const stream = videoRef.current?.srcObject as MediaStream
            try {
              const track = stream.getVideoTracks()[0]
              const previous = track.getConstraints().advanced?.[0]
              await track.applyConstraints({ advanced: [{ ...previous, torch: !lit } as MediaTrackConstraintSet] })
              setLit(!lit)
            } catch { setTorch(false) }
          }}><Glyph name='light' /></button>}
        </div>
      </header>
      <div class='sc-board'>
        {photo && lens ? <div class='sc-review'>
          <Suspense fallback={<span role='status'>Abriendo imagen…</span>}>
            <ProductLens {...lens} photo={photo} retry={restart} close={stopLens} disabled={inactive || lens.disabled} />
          </Suspense>
        </div> : <div class='sc-stage'>
          <div class='sc-view'>
            <video ref={videoRef} muted playsInline autoPlay onClick={focusAt} aria-label='Vista previa de la cámara' />
            {live && <>
              <div class='sc-guides'><i /><i /><i /><i />{!visual && <span />}</div>
              <div class='sc-badge' data-blocked={!!inactive}>{adjusting ? 'Enfocando…' : inactive ? 'En espera' : visual ? 'Lens en vivo' : 'Escaneando'}</div>
              {multiple && <button type='button' class='sc-swap' title='Cambiar cámara' aria-label='Cambiar cámara' disabled={adjusting}
                onClick={() => { setFront(v => !v); restart() }}><Glyph name='swap' /></button>}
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
        </div>}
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
          {!photo && <div class='sc-tools'>
            {visual && !continuous && live && <button type='button' onClick={() => setPaused(!paused)}>
              <Glyph name={paused ? 'play' : 'pause'} />{paused ? 'Continuar' : 'Pausar'}</button>}
            <label title='Usar cámara del celular' data-off={!!inactive || reading}>
              <Glyph name='camera' />{focusLimited ? 'Cámara nativa' : 'Cámara'}
              <input type='file' accept='image/*' capture='environment' aria-label='Usar cámara del celular' disabled={inactive || reading} onChange={selectFile} />
            </label>
            {visual && live && <button type='button' class='sc-shutter' aria-label='Tomar foto' title='Tomar foto' disabled={inactive || adjusting} onClick={capture}><i /></button>}
            <label data-off={!!inactive || reading}><Glyph name='gallery' />Galería
              <input type='file' accept='image/*' aria-label='Elegir foto' disabled={inactive || reading} onChange={selectFile} />
            </label>
          </div>}
        </div>
      </div>
    </dialog>, document.body
  )
}
