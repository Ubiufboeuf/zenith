import { SaleLink } from '@/components/link/SaleLink'
import { SaleDraftManager } from './SaleDraftManager'
import { NewSaleContent } from './NewSaleContent'
import { useNewSaleWorkspace } from '@/hooks/sales/useNewSaleWorkspace'

export function NewSaleWorkspace () {
  const controller = useNewSaleWorkspace()
  const { state, activeDraftId, isSwitching, isRetrying, saveError, selectDraft, discardDraft } = controller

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
        <NewSaleContent controller={controller} />
      </div>
      { saveError && state.status !== 'pending' && (
        <div role='alert' class='fixed bottom-4 left-4 z-40 alert alert-warning w-fit shadow-lg'>
          {saveError}
        </div>
      ) }
    </div>
  )
}
