import { SaleLink } from '@/components/link/SaleLink'
import { useEffect, useRef, useState } from 'preact/hooks'
import { NewSaleSkeleton } from './states/NewSaleSkeleton'
import { PendingSaleView } from './states/PendingSaleView'
import { SaleUnavailable } from './states/SaleUnavailable'
import { ListView } from './ListView'
import { DetailsPanel } from './DetailsPanel'
import { CheckoutModal } from './CheckoutModal'
import { SaleDraftManager } from './SaleDraftManager'
import { initializeSaleDraft, subscribeToSaleDraft } from '@/lib/sales/saleDraftLifecycle'
import { getSessionDraftId, clearSessionDraftId, setSessionDraftId } from '@/lib/sales/saleDraftSession'
import { retryPendingSale } from '@/lib/sales/checkout'
import { deleteSaleDraft } from '@/lib/sales/saleDrafts'
import { getPendingSaleByDraftId } from '@/lib/sales/pendingSales'
import { useNewSaleStore } from '@/stores/newSaleStore'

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
  const actionLock = useRef(false)
  const [isSwitching, setIsSwitching] = useState(false)
  const subscriptionRef = useRef<ReturnType<typeof subscribeToSaleDraft> | undefined>(undefined)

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
          }, result.persisted)

          subscriptionRef.current = subscription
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
      if (subscriptionRef.current === subscription) subscriptionRef.current = undefined

      if (subscription) {
        void subscription.flush(true).finally(() => release?.())
      } else {
        release?.()
      }
    }
  }, [])

  async function handleRetry () {
    if (state.status !== 'pending' || retryLock.current || actionLock.current) return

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

  async function runDraftAction (action: () => Promise<boolean | void>, allowFailure = false) {
    if (actionLock.current || retryLock.current || useNewSaleStore.getState().isCheckoutModalOpen) return

    actionLock.current = true
    setIsSwitching(true)
    setSaveError('')

    let navigating = false

    try {
      await subscriptionRef.current?.flush(allowFailure)
      navigating = await action() === true
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo gestionar el borrador')
    } finally {
      if (!navigating) {
        actionLock.current = false
        setIsSwitching(false)
      }
    }
  }

  function selectDraft (draftId?: string) {
    return runDraftAction(async () => {
      const currentId = getSessionDraftId()

      if (draftId) {
        setSessionDraftId(draftId)
      } else if (currentId) {
        clearSessionDraftId(currentId)
      }

      location.reload()
      return true
    })
  }

  function discardDraft (draftId: string) {
    if (!window.confirm('¿Eliminar este borrador?')) return

    return runDraftAction(async () => {
      const isActive = state.status === 'ready' && state.draft.draftId === draftId
      const unlock = isActive ? undefined : await lockDraft(draftId)

      if (!isActive && !unlock) {
        throw new Error('El borrador está abierto en otra pestaña')
      }

      try {
        if (await getPendingSaleByDraftId(draftId)) {
          throw new Error('El borrador tiene un envío sin confirmar')
        }

        await deleteSaleDraft(draftId)

        if (getSessionDraftId() === draftId) {
          clearSessionDraftId(draftId)
          location.reload()
          return true
        }
      } finally {
        unlock?.()
      }
    }, true)
  }

  const activeDraftId = state.status === 'ready'
    ? state.draft.draftId
    : state.status === 'pending'
      ? state.pending.draftId
      : getSessionDraftId() ?? undefined

  function renderContent () {
    if (isSwitching || state.status === 'loading') return <NewSaleSkeleton />

    if (state.status === 'ready') {
      return (
        <>
          <ListView />
          <DetailsPanel />
          <CheckoutModal beforeCheckout={async () => { await subscriptionRef.current?.flush(true) }} />
        </>
      )
    }

    if (state.status === 'pending') {
      return (
        <PendingSaleView
          pending={state.pending}
          saveError={saveError}
          isRetrying={isRetrying}
          onRetry={handleRetry}
        />
      )
    }

    if (state.status === 'locked') {
      return (
        <SaleUnavailable
          title='Esta venta está abierta en otra pestaña'
          message='Seleccioná otro borrador o iniciá una nueva venta.'
        />
      )
    }

    return (
      <SaleUnavailable
        title='No se pudo recuperar la venta'
        message={state.message}
        error
      />
    )
  }

  return (
    <div class='flex flex-col flex-1 min-w-0 min-h-0 mobile:overflow-hidden'>
      <SaleDraftManager
        activeDraftId={activeDraftId}
        disabled={isSwitching || isRetrying || state.status === 'loading'}
        onSelect={selectDraft}
        onDelete={discardDraft}
      >
        {state.status === 'ready' && !isSwitching && <SaleLink draftId={state.draft.draftId} />}
      </SaleDraftManager>
      <div class='flex flex-1 min-w-0 min-h-0'>
        {renderContent()}
      </div>
      { saveError && state.status !== 'pending' && (
        <div role='alert' class='fixed bottom-4 left-4 z-40 alert alert-warning w-fit shadow-lg'>
          {saveError}
        </div>
      ) }
    </div>
  )
}
