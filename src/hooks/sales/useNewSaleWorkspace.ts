import { useEffect, useRef, useState } from 'preact/hooks'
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

export function useNewSaleWorkspace () {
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


  async function beforeCheckout () {
    await subscriptionRef.current?.flush(true)
  }

  return { state, activeDraftId, isSwitching, isRetrying, saveError, handleRetry, selectDraft, discardDraft, beforeCheckout }
}

export type NewSaleWorkspaceController = ReturnType<typeof useNewSaleWorkspace>
