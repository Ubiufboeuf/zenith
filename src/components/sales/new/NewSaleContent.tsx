import type { NewSaleWorkspaceController } from '@/hooks/sales/useNewSaleWorkspace'
import { NewSaleSkeleton } from './states/NewSaleSkeleton'
import { PendingSaleView } from './states/PendingSaleView'
import { SaleUnavailable } from './states/SaleUnavailable'
import { ListView } from './ListView'
import { DetailsPanel } from './DetailsPanel'
import { CheckoutModal } from './CheckoutModal'

export function NewSaleContent ({ controller }: { controller: NewSaleWorkspaceController }) {
  const { state, isSwitching, isRetrying, saveError, handleRetry, beforeCheckout } = controller

  if (isSwitching || state.status === 'loading') return <NewSaleSkeleton />

  if (state.status === 'ready') {
    return (
      <>
        <ListView />
        <DetailsPanel />
        <CheckoutModal beforeCheckout={beforeCheckout} />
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
