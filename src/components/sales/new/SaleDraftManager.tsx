import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { getSaleDrafts } from '@/lib/sales/saleDrafts'
import { getPendingSales } from '@/lib/sales/pendingSales'
import { subscribeToSaleDraftEvents } from '@/lib/sales/saleDraftChannel'
import type { SaleDraft } from '@/types/sales/saleDraftTypes'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'

interface Props {
  children?: ComponentChildren
  activeDraftId?: string
  disabled: boolean
  onSelect: (draftId?: string) => void
  onDelete: (draftId: string) => void
}

export function SaleDraftManager ({ activeDraftId, disabled, onSelect, onDelete, children }: Props) {
  const [drafts, setDrafts] = useState<SaleDraft[]>([])
  const [operations, setOperations] = useState<PendingSale[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let disposed = false
    let revision = 0

    async function refresh () {
      const current = ++revision

      try {
        const [saved, pending] = await Promise.all([getSaleDrafts(), getPendingSales()])
        if (disposed || current !== revision) return

        const pendingIds = new Set(pending.map(({ draftId }) => draftId))
        setDrafts(saved
          .filter(({ draftId }) => !pendingIds.has(draftId))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        )
        setOperations(pending.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
        setError('')
      } catch (error) {
        if (disposed || current !== revision) return
        console.error(error)
        setError('No se pudieron recuperar los borradores')
      }
    }

    const unsubscribe = subscribeToSaleDraftEvents(() => { void refresh() })
    window.addEventListener('focus', refresh)
    void refresh()

    return () => {
      disposed = true
      unsubscribe()
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <div class='flex mobile:grid grid-cols-2 items-center gap-2 shrink-0 desktop:border-b border-base-content/20 px-4 mobile:px-2 py-2 mobile:py-4'>
      <Button class='desktop:btn-sm mobile:btn-soft' disabled={disabled} onClick={() => onSelect()}>
        Nueva venta
      </Button>
      <details class='dropdown mobile:dropdown-end'>
        <summary class='btn desktop:btn-sm mobile:w-full mobile:btn-soft'>Borradores ({drafts.length})</summary>
        <div class='dropdown-content z-17 bg-base-100 rounded-lg shadow-lg border border-base-content/20 p-2 w-80 max-h-96 overflow-y-auto'>
          { error && <p class='text-error text-sm p-2'>{error}</p> }
          { !drafts.length && <p class='text-sm p-2 text-base-content/60 mobile:text-center'>No hay borradores</p> }
          { drafts.map((draft) => (
            <div key={draft.draftId} class='flex items-center gap-2 p-2'>
              <button
                type='button'
                class='flex-1 text-left min-w-0'
                disabled={disabled || draft.draftId === activeDraftId}
                onClick={() => onSelect(draft.draftId)}
              >
                <strong>{draft.data.listedItems.length} artículos</strong>
                <span class='block text-xs text-base-content/60'>{new Date(draft.updatedAt).toLocaleString()}</span>
                { draft.draftId === activeDraftId && <span class='text-xs'>Venta actual</span> }
              </button>
              <Button size='xs' disabled={disabled} onClick={() => onDelete(draft.draftId)}>Borrar</Button>
            </div>
          )) }
          { operations.length > 0 && (
            <div class='border-t border-base-content/20 mt-2 pt-2'>
              <p class='text-xs font-semibold px-2'>Envíos sin confirmar</p>
              { operations.map((operation) => (
                <button
                  key={operation.requestId}
                  type='button'
                  class='block w-full p-2 text-left text-sm'
                  disabled={disabled || operation.draftId === activeDraftId}
                  onClick={() => onSelect(operation.draftId)}
                >
                  {new Date(operation.createdAt).toLocaleString()}
                </button>
              )) }
            </div>
          ) }
        </div>
      </details>
      {children}
    </div>
  )
}
