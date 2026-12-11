import { getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { useMobileStore } from '@/stores/mobileStore'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconArrowLeft } from '../ui/Icons'
import { SaleSummary } from '../sales/new/panel/SaleSummary'
import { MobileSaleInfo } from './details/MobileSaleInfo'
import { MobileClientAndSeller } from './details/MobileClientAndSeller'

interface Props {
  client?: string | null
  onSelectClient?: () => void
}

export function MobileDetailsPanel ({ client, onSelectClient }: Props = {}) {
  const newSalePanel = useMobileStore((state) => state.newSalePanel)
  const setNewSalePanel = useMobileStore((state) => state.setNewSalePanel)

  const total = useNewSaleStore((state) => state.total)
  const saleCurrency = useNewSaleStore((state) => state.currency)
  const canCheckout = useNewSaleStore((state) => state.listedItems.some((item) => item.enabled))
  const openCheckoutModal = useNewSaleStore((state) => state.openCheckoutModal)

  const displayTotal = getAmountToDisplayFromDefaultCurrency(total, saleCurrency, 2, 2)

  return (
    <section
      class='fixed inset-0 z-30 w-dvw h-dvh flex flex-col bg-base-200'
      hidden={newSalePanel !== 'details'}
    >
      <header class='h-16 shrink-0 flex items-center gap-2 px-2 border-b border-base-content/20 bg-base-100'>
        <Button fill='ghost' shape='square' title='Volver a productos' onClick={() => setNewSalePanel('products')}>
          <Icon><IconArrowLeft /></Icon>
        </Button>
        <h1 class='text-lg font-semibold'>Detalles de la venta</h1>
      </header>

      <div class='flex-1 min-h-0 overflow-y-auto px-3 py-4'>
        <div class='flex flex-col gap-5'>
          <MobileSaleInfo />
          <div class='h-px bg-base-content/20' />
          <MobileClientAndSeller client={client} onSelectClient={onSelectClient} />
          <div class='h-px bg-base-content/20' />
          <SaleSummary showTotal={false} mobile />
        </div>
      </div>

      <footer class='shrink-0 flex flex-col gap-4 px-2 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-base-content/20 bg-base-200'>
        <div class='flex items-center justify-between gap-2 px-2'>
          <span class='text-base-content/70'>Total</span>
          <span class='text-xl text-primary font-semibold'>{displayTotal}</span>
        </div>
        <Button color='primary' class='w-full' disabled={!canCheckout} onClick={() => openCheckoutModal()}>
          Cobrar
        </Button>
      </footer>
    </section>
  )
}
