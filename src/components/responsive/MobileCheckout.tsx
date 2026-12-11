import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconArrowLeft, IconPlus } from '@/components/ui/Icons'
import { useMobileStore } from '@/stores/mobileStore'
import type { ComponentChildren, RefObject } from 'preact'

interface Props {
  modalRef: RefObject<HTMLDialogElement>
  displayTotal: string | number
  isLocked: boolean
  paymentCards: ComponentChildren
  paymentSummary: ComponentChildren
  saveActions: ComponentChildren
  onClose: () => void
  onAddPayment: () => void
}

export function MobileCheckout ({ modalRef, displayTotal, isLocked, paymentCards, paymentSummary, saveActions, onClose, onAddPayment }: Props) {
  const setNewSalePanel = useMobileStore((state) => state.setNewSalePanel)

  return (
    <dialog
      ref={modalRef}
      aria-label='Cobrar venta'
      class='fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none p-0 open:flex flex-col bg-base-200 text-base-content outline-0'
      onCancel={(event) => {
        event.preventDefault()
        setNewSalePanel('products')
        onClose()
      }}
    >
      <section class='flex flex-col w-full h-full min-h-0'>
        <header class='h-16 shrink-0 flex items-center gap-2 px-3 border-b border-base-content/20 bg-base-100'>
          <Button
            fill='ghost'
            shape='square'
            title='Cerrar cobro'
            onClick={onClose}
            disabled={isLocked}
          >
            <Icon class='size-5'>
              <IconArrowLeft />
            </Icon>
          </Button>
          <h1 class='text-lg font-semibold'>Cobrar venta</h1>
        </header>

        <div class='flex flex-col items-center shrink-0 gap-1 px-3 py-4 border-b border-base-content/20'>
          <span class='text-xs text-base-content/60 font-semibold uppercase'>Total a pagar</span>
          <strong class='text-3xl text-primary tabular-nums max-w-full break-all text-center'>
            {displayTotal}
          </strong>
        </div>

        <fieldset disabled={isLocked} class='flex-1 min-h-0 min-w-0 overflow-y-auto px-2 py-3'>
          <div class='flex flex-col gap-2'>
            {paymentCards}
            <Button
              fill='outline'
              class='w-full border-dashed border-base-content/30'
              onClick={onAddPayment}
              disabled={isLocked}
            >
              <Icon class='size-4'><IconPlus /></Icon>
              <span>Agregar pago</span>
            </Button>
          </div>
        </fieldset>

        <footer class='shrink-0 max-h-[50dvh] overflow-y-auto flex flex-col gap-3 px-2 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-base-content/20 bg-base-200'>
          <div class='flex flex-col gap-2 px-2'>
            {paymentSummary}
          </div>
          <div class='flex flex-col gap-2'>
            {saveActions}
          </div>
        </footer>
      </section>
    </dialog>
  )
}
