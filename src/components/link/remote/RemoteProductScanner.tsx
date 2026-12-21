import { useRemoteProductScanner } from '@/hooks/link/useRemoteProductScanner'
import { CodeDestination } from '../../products/new/CodeDestination'
import { CameraModal } from '@/components/ui/camera/CameraModal'
import { ScanActions } from '@/components/ui/camera/CameraControls'
import { MODALS } from '@/stores/modalStore'
import { CameraButton } from '@/components/ui/camera/CameraButton'

export function RemoteProductScanner ({ editor }: { editor?: string }) {
  const controller = useRemoteProductScanner(editor)
  const { input, setInput, paused, setPaused, busy, message, error, pendingCode, setPendingCode, scan, start, close } = controller

  const feedback = (
    <span
      role='status'
      class={error ? 'text-error wrap-anywhere' : 'text-accent wrap-anywhere'}
    >
      {busy ? 'Confirmando…' : error || message}
    </span>
  )

  return (
    <>
      { pendingCode && (
        <CodeDestination
          code={pendingCode}
          cancel={() => setPendingCode('')}
          choose={target => {
            setPendingCode('')
            void scan(pendingCode, target)
          }}
        />
      ) }

      <CameraButton
        modal={MODALS.CAMERA_LINK_PRODUCTS}
        label='Cámara'
        class='btn-accent btn-soft'
      />

      <form
        class='hidden sm:flex gap-2'
        onSubmit={event => {
          event.preventDefault()
          if (input.trim()) void scan(input.trim())
        }}
      >
        <input
          class='input flex-1 min-w-0'
          aria-label='Código de producto'
          placeholder='Código de producto'
          value={input}
          maxLength={128}
          readOnly={busy}
          onInput={event => setInput(event.currentTarget.value)}
        />
        <button
          class='btn btn-soft'
          disabled={!input.trim() || busy}
        >
          {editor ? 'Añadir' : 'Buscar'}
        </button>
      </form>

      {(busy || error || message) && feedback}

      <CameraModal
        modal={MODALS.CAMERA_LINK_PRODUCTS}
        continuous
        lens={editor ? undefined : {
          onAdd: code => { void scan(code) },
          label: 'Buscar'
        }}
        blocked={paused || busy || !!pendingCode}
        onOpen={start}
        onClose={close}
        onScan={scan}
      >
        <ScanActions
          paused={paused}
          toggle={() => setPaused(!paused)}
          error={!!error}
          message={busy
            ? 'Confirmando…'
            : error || message || (editor ? 'Nuevo producto' : 'Buscar en Productos')}
        />
      </CameraModal>
    </>
  )
}
