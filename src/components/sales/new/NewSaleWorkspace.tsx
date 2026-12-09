import { useEffect, useRef, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ListView } from './ListView'
import { DetailsPanel } from './DetailsPanel'
import { CheckoutModal } from './CheckoutModal'
import { initializeSaleDraft, subscribeToSaleDraft } from '@/lib/sales/saleDraftLifecycle'
import { getSessionDraftId, clearSessionDraftId } from '@/lib/sales/saleDraftSession'
import { retryPendingSale } from '@/lib/sales/checkout'

type WorkspaceState =
  | Awaited<ReturnType<typeof initializeSaleDraft>>
  | { status: 'loading' }
  | { status: 'locked' }
  | { status: 'error', message: string }

function lockDraft (draftId: string): Promise<(() => void) | null> {
  return new Promise((resolve, reject) => {
    navigator.locks.request(
      `zenith:sales:draft:${draftId}`,
      { ifAvailable: true },
      async (lock) => {
        if (!lock) {
          resolve(null)
          return
        }

        await new Promise<void>((release) => {
          resolve(release)
        })
      }
    ).catch(reject)
  })
}

export function NewSaleWorkspace () {
  const [state, setState] = useState<WorkspaceState>({
    status: 'loading'
  })

  const [saveError, setSaveError] = useState('')
  const [isRetrying, setIsRetrying] = useState(false)
  const retryLock = useRef(false)

  useEffect(() => {
    let disposed = false
    let release: (() => void) | null = null
    let subscription: ReturnType<typeof subscribeToSaleDraft> | undefined

    async function acquireLock (draftId: string) {
      const unlock = await lockDraft(draftId)

      if (disposed) {
        unlock?.()
        return false
      }

      if (!unlock) {
        setState({ status: 'locked' })
        return false
      }

      release?.()
      release = unlock

      return true
    }

    async function initialize () {
      try {
        const previousId = getSessionDraftId()

        if (previousId && !await acquireLock(previousId)) return

        const result = await initializeSaleDraft()

        if (disposed) return

        if (result.status === 'ready') {
          const { draft } = result

          if (draft.draftId !== previousId) {
            if (!await acquireLock(draft.draftId)) return
          }

          subscription = subscribeToSaleDraft(draft, (error) => {
            console.error(error)
            setSaveError('No se pudo guardar el borrador localmente')
          })
        }

        setState(result)
      } catch (error) {
        release?.()

        if (disposed) return

        setState({
          status: 'error',
          message: error instanceof Error
            ? error.message
            : 'No se pudo recuperar la venta'
        })
      }
    }

    void initialize()

    return () => {
      disposed = true
      subscription?.stop()
      release?.()
    }
  }, [])

  async function handleRetry () {
    if (state.status !== 'pending' || retryLock.current) return

    retryLock.current = true
    setIsRetrying(true)
    setSaveError('')

    try {
      await retryPendingSale(state.pending.requestId)
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'No se pudo confirmar la venta'
      )

      retryLock.current = false
      setIsRetrying(false)
      return
    }

    try {
      clearSessionDraftId(state.pending.draftId)
    } catch (error) {
      console.error(error)
    }

    location.reload()
  }

  if (state.status === 'ready') {
    return (
      <>
        <ListView />
        <DetailsPanel />
        <CheckoutModal />

        { saveError && (
          <div
            role='alert'
            class='fixed bottom-4 left-4 z-40 alert alert-warning w-fit shadow-lg'
          >
            {saveError}
          </div>
        ) }
      </>
    )
  }

  return (
    <div class='flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center'>
      { state.status === 'loading' && (
        <>
          <LoadingSpinner />
          <span class='text-base-content/60'>
            Recuperando venta...
          </span>
        </>
      ) }

      { state.status === 'locked' && (
        <>
          <strong>Esta venta está abierta en otra pestaña</strong>
          <span class='text-sm text-base-content/60'>
            Cerrá la otra pestaña para continuar editándola.
          </span>
          <Button onClick={() => location.reload()}>
            Reintentar
          </Button>
        </>
      ) }

      { state.status === 'error' && (
        <>
          <strong>No se pudo recuperar la venta</strong>
          <span class='text-sm text-error'>{state.message}</span>
          <Button onClick={() => location.reload()}>
            Reintentar
          </Button>
        </>
      ) }

      { state.status === 'pending' && (
        <>
          <strong>Hay una venta pendiente de confirmación</strong>
          <span class='text-sm text-base-content/60'>
            Debés resolverla antes de continuar.
          </span>

          { saveError && (
            <span role='alert' class='text-error'>
              {saveError}
            </span>
          ) }

          <Button
            color='primary'
            disabled={isRetrying}
            onClick={handleRetry}
          >
            {isRetrying ? 'Confirmando...' : 'Reintentar operación'}
          </Button>

          <Button
            fill='ghost'
            onClick={() => location.href = '/sales'}
            disabled={isRetrying}
          >
            Volver a ventas
          </Button>
        </>
      ) }
    </div>
  )
}
