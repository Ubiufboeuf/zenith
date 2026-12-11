import { useEffect, useRef, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconArrowLeft, IconReload } from '@/components/ui/Icons'
import type { IScannerControls } from '@zxing/browser'

interface Props {
  onScan: (code: string) => void
  onClose: () => void
  feedback?: string
}

type ScannerStatus = 'loading' | 'scanning' | 'detected' | 'error'

export function BarcodeScanner ({ onScan, onClose, feedback }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  onScanRef.current = onScan

  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<ScannerStatus>('loading')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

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
      setStatus('loading')
      setError('')
      setCode('')

      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error('La cámara requiere HTTPS y un navegador compatible.')
        }

        const { BrowserMultiFormatReader } = await import('@zxing/browser')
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

        const reader = new BrowserMultiFormatReader()

        controls = await reader.decodeFromStream(
          stream,
          video!,
          (result, _, currentControls) => {
            if (disposed || detected || !result) return

            const value = result.getText()
            if (!value) return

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
  }, [attempt])

  return (
    <section class='fixed inset-0 z-40 w-dvw h-dvh flex flex-col bg-base-200'>
      <header class='h-16 shrink-0 flex items-center gap-2 px-2 border-b border-base-content/20 bg-base-100'>
        <Button
          fill='ghost'
          shape='square'
          title='Volver'
          onClick={onClose}
        >
          <Icon><IconArrowLeft /></Icon>
        </Button>

        <h1 class='text-lg font-semibold'>Escanear código</h1>
      </header>

      <div class='flex-1 min-h-0 overflow-y-auto flex flex-col p-3'>
        <div class='w-full max-w-md mx-auto my-auto flex flex-col gap-4'>
          {/* Camera */}
          <div class='relative w-full aspect-square shrink-0 overflow-hidden rounded-lg border border-base-content/20 bg-black'>
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              class='absolute inset-0 size-full object-cover'
            />

            {/* Scanner overlay */}
            {status === 'scanning' && (
              <div class='absolute inset-0 pointer-events-none'>
                <div class='absolute inset-[12%] rounded-xl border-2 border-white/70'>
                  <div class='absolute top-1/2 inset-x-3 h-px -translate-y-1/2 bg-red-400/80' />
                </div>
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
          <div class='px-2 text-center' role='status'>
            {status === 'loading' && (
              <span class='text-base-content/60'>
                Iniciando cámara...
              </span>
            )}

            {status === 'scanning' && (
              <span class='text-base-content/70'>
                Apunta a un código de barras o QR.
              </span>
            )}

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
        </div>
      </div>

      <footer class='shrink-0 p-2 pb-4 border-t border-base-content/20 flex flex-col gap-2'>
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
      </footer>
    </section>
  )
}
