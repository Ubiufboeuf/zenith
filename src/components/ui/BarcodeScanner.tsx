import { createPortal, lazy, Suspense } from 'preact/compat'
import type { LensOptions } from '../products/ProductLens'
const ProductLens = lazy(async () => ({ default: (await import('../products/ProductLens')).ProductLens }))
import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { cameraPoint, focusCamera } from '@/lib/cameraFocus'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconArrowLeft, IconReload } from '@/components/ui/Icons'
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
  const [photo, setPhoto] = useState<Blob | HTMLCanvasElement>()
  const shell = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!shell.current?.open) shell.current?.showModal()
    const hide = () => { if (document.hidden && !photo) setAttempt(value => value + 1) }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [photo])

  useEffect(() => {
    if (!visual || photo) return
    function paste (event: ClipboardEvent) {
      const file = event.clipboardData?.files[0]
      if (file?.type.startsWith('image/')) {
        event.preventDefault()
        setPhoto(file)
      }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  }, [visual, photo])

  function capture () {
    const video = videoRef.current
    if (!video?.videoWidth || !video.videoHeight) return
    const side = Math.min(video.videoWidth, video.videoHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(side, 960)
    canvas.getContext('2d')!.drawImage(video, (video.videoWidth - side)/2, (video.videoHeight - side)/2, side, side, 0, 0, canvas.width, canvas.height)
    setPhoto(canvas)
  }

  const [focus, setFocus] = useState<{ x: number, y: number, message?: string }>()
  const focusing = useRef(false)
  const [torch, setTorch] = useState(false)
  const [lit, setLit] = useState(false)
  const blockedRef = useRef(blocked)
  blockedRef.current = blocked
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  onScanRef.current = onScan

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<ScannerStatus>('loading')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')

  useEffect(() => {
    if (!focus) return
    const timeout = setTimeout(() => setFocus(undefined), focus.message ? 2300 : 1100)
    return () => clearTimeout(timeout)
  }, [focus])

  async function focusAt (event: MouseEvent) {
    const video = videoRef.current
    const track = (video?.srcObject as MediaStream | null)?.getVideoTracks()[0]
    if (!video?.videoWidth || !video.videoHeight || !track || focusing.current || status !== 'scanning') return
    const rect = video.getBoundingClientRect()
    const tap = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const point = cameraPoint(tap, rect.width, rect.height, video.videoWidth, video.videoHeight)
    focusing.current = true
    setFocus(tap)
    try {
      const supported = navigator.mediaDevices.getSupportedConstraints?.() as { pointsOfInterest?: boolean }
      const result = await focusCamera(track, point, !!supported?.pointsOfInterest, lit)
      if (track.readyState !== 'live') return
      if (result === 'auto') setFocus({ ...tap, message: 'Enfoque automático · Punto sin confirmar' })
      if (result === 'unavailable') setFocus({ ...tap, message: 'Enfoque táctil no disponible' })
    } catch {
      setFocus({ ...tap, message: 'No se pudo ajustar el enfoque' })
    } finally {
      focusing.current = false
    }
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video || photo || document.hidden) return

    let previous = ''
    let lastSeen = 0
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
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        })

        if (disposed) {
          stop()
          return
        }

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
            if (disposed || detected || !result) return

            const value = result.getText()
            if (!value) return

            if (continuous) {
              const now = performance.now()
              const duplicate = previous === value && now - lastSeen < 1600
              if (previous === value) lastSeen = now
              if (duplicate || blockedRef.current) return
              previous = value
              lastSeen = now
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
  }, [attempt, continuous, visual, photo])

  const live = status === 'scanning'
  return createPortal(
    <dialog ref={shell} class='fixed inset-0 m-0 max-h-none max-w-none w-dvw h-dvh open:flex flex-col bg-base-200 text-base-content' onCancel={onClose}
      onKeyDown={e => e.stopPropagation()} onKeyUp={e => e.stopPropagation()}
      onDragOver={e => { if (visual) e.preventDefault() }} onDrop={e => {
        if (!visual) return
        e.preventDefault()
        if (!photo && e.dataTransfer?.files[0]) setPhoto(e.dataTransfer.files[0])
      }}>
      <header class='h-16 shrink-0 flex items-center gap-2 px-2 border-b border-base-content/20 bg-base-100'>
        <Button
          fill='ghost'
          shape='square'
          title='Volver'
          onClick={onClose}
        >
          <Icon><IconArrowLeft /></Icon>
        </Button>

        {lens ? <div class='join' role='group' aria-label='Modo de cámara'>
          {['Escáner', 'Lens'].map((name, i) => <button type='button' key={name} aria-pressed={visual === !!i}
            class={'join-item btn btn-sm ' + (visual === !!i ? 'btn-primary' : 'btn-soft')}
            onClick={() => { if (visual !== !!i) { setPhoto(undefined); setVisual(!!i); setTorch(false) } }}>{name}</button>)}
        </div> : !continuous && <h1 class='text-lg font-semibold'>Escanear código</h1>}
        {!photo && torch && <button class='btn btn-sm ml-auto' onClick={async () => {
          const stream = videoRef.current?.srcObject as MediaStream
          try {
            const track = stream.getVideoTracks()[0]
            const previous = track.getConstraints().advanced?.[0]
            await track.applyConstraints({ advanced: [{ ...previous, torch: !lit } as MediaTrackConstraintSet] })
            setLit(!lit)
          } catch { setTorch(false) }
        }}>{lit ? 'Apagar' : 'Linterna'}</button>}
      </header>

      <div class='flex-1 min-h-0 overflow-y-auto flex flex-col p-3'>
        {photo && lens ? <Suspense fallback={<span class='loading loading-spinner m-auto' />}>
          <ProductLens {...lens} photo={photo} retry={() => setPhoto(undefined)} close={onClose} disabled={blocked || lens.disabled} />
        </Suspense> : <div class={`w-full max-w-md mx-auto my-auto flex flex-col gap-4 ${continuous && live ? 'sm:landscape:max-w-4xl sm:landscape:flex-row sm:landscape:items-center' : ''}`}>
          {/* Camera */}
          <div class={`relative w-full aspect-square shrink-0 overflow-hidden rounded-lg border border-base-content/20 bg-black
            ${continuous && live ? 'sm:landscape:w-[min(50%,100dvh-6rem)]' : 'mx-auto max-w-[max(12rem,100dvh-13rem)]'}`}>
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              onClick={focusAt}
              class='absolute inset-0 size-full object-cover cursor-crosshair touch-manipulation'
            />

            {/* Scanner overlay */}
            {status === 'scanning' && (
              <div class='absolute inset-0 pointer-events-none'>
                {focus && (focus.message
                  ? <span role='status' class='absolute bottom-2 inset-x-2 z-10 text-sm text-center text-white bg-black rounded-lg py-2'>{focus.message}</span>
                  : <span class='absolute z-10 size-14 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-yellow-300'
                    style={{ left: focus.x, top: focus.y }} />)}
                {!visual && <div class='absolute inset-[12%] rounded-xl border-2 border-white/70'>
                  <div class='absolute top-1/2 inset-x-3 h-px -translate-y-1/2 bg-red-400/80' />
                </div>}
              </div>
            )}

            {/* Loading */}
            {status === 'loading' && (
              <div class='absolute inset-0 flex items-center justify-center text-white'>
                <span class='loading loading-spinner' />
              </div>
            )}
          </div>

          {/* Feedback */}
          <div class='flex-1 min-w-0 px-2 text-center wrap-anywhere' role='status'>
            {status === 'loading' && (
              <span class='text-base-content/60'>
                Iniciando cámara...
              </span>
            )}

            {!visual && continuous && live && children}
            {visual && <p class='text-sm text-base-content/70'>Solo se envía a Aegis la foto que captures o elijas.</p>}

            {status === 'error' && (
              <span class='text-error text-sm'>{error}</span>
            )}

            {status === 'detected' && (
              <div class='flex flex-col gap-1'>
                <strong class='wrap-anywhere'>{code}</strong>

                <span class={`text-sm ${feedback ? 'text-error' : 'text-base-content/60'}`}>
                  {feedback ?? 'Código detectado'}
                </span>
              </div>
            )}
          </div>
        </div>}
      </div>

      {visual && !photo && <footer class='shrink-0 flex flex-wrap gap-2 p-3 bg-base-100 border-t border-base-content/20'>
        {status === 'error' ? <label class='btn btn-primary flex-1 relative overflow-hidden'>Sacar foto
          <input class='absolute inset-0 opacity-0' type='file' accept='image/*' capture='environment' onChange={e => setPhoto(e.currentTarget.files?.[0])} />
        </label> : <button type='button' class='btn btn-primary flex-1' disabled={!live || blocked} onClick={capture}>Tomar foto</button>}
        <label class='btn btn-soft flex-1 relative overflow-hidden'>Elegir foto
          <input class='absolute inset-0 opacity-0 cursor-pointer' type='file' accept='image/*' onChange={e => setPhoto(e.currentTarget.files?.[0])} />
        </label>
      </footer>}
      {!visual && !live && <footer class='shrink-0 p-2 pb-4 border-t border-base-content/20 flex flex-col gap-2'>
        {(status === 'detected' || status === 'error') && (
          <Button
            color='primary'
            class='w-full'
            onClick={() => setAttempt((value) => value + 1)}
          >
            <Icon class='size-4'><IconReload /></Icon>
            Escanear otro código
          </Button>
        )}

        <Button fill='soft' class='w-full' onClick={onClose}>
          Volver
        </Button>
      </footer>}
    </dialog>, document.body
  )
}
