import type { ComponentChildren } from 'preact'
import type { CheckoutController } from '@/hooks/sales/useCheckoutModal'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconPlus, IconX } from '@/components/ui/Icons'

interface Props {
  controller: CheckoutController
  paymentCards: ComponentChildren
  paymentSummary: ComponentChildren
  saveActions: ComponentChildren
}

export function DesktopCheckout ({ controller, paymentCards, paymentSummary, saveActions }: Props) {
  const { modalRef, displayTotal, isLocked, handleClose, handleExitModal, createPayment } = controller

  return (
    <dialog
      ref={modalRef}
      aria-label='Cobrar venta'
      class='fixed inset-0 m-0 h-screen max-h-none w-screen max-w-none open:flex items-center justify-center bg-black/30 outline-0'
      onClick={handleExitModal}
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
    >
      <div class='h-full max-h-8/10 w-full max-w-8/10 flex justify-between rounded-xl overflow-hidden'>

        {/* Métodos de pago */}
        <fieldset
          disabled={isLocked}
          class='relative h-full max-h-full min-w-0 w-full px-6 overflow-y-auto outline-0 bg-base-100'
        >
          <div class='sticky top-0 z-1 h-fit w-full flex items-center gap-4 py-5 bg-base-100'>
            <span class='text-sm text-base-content/50 font-semibold uppercase'>
              Métodos de pago
            </span>

            <Button
              fill='outline'
              size='sm'
              class='not-shr:border-base-content/20 ml-auto'
              onClick={createPayment}
              disabled={isLocked}
            >
              <Icon class='size-4'>
                <IconPlus />
              </Icon>

              <span>Agregar pago</span>
            </Button>
          </div>

          <div class='flex flex-col h-fit w-full flex-1 gap-3 pb-6'>
            {paymentCards}
          </div>
        </fieldset>

        {/* Resumen y acciones */}
        <div class='relative flex flex-col w-88 shrink-0 px-6 overflow-y-auto h-full bg-base-200 border-l border-base-content/20'>

          {/* Cerrar modal */}
          <Button
            fill='ghost'
            shape='square'
            class='absolute right-3 top-3 text-base-content opacity-60 shr:opacity-100'
            onClick={handleClose}
            disabled={isLocked}
          >
            <Icon class='size-5'>
              <IconX />
            </Icon>
          </Button>

          {/* Total */}
          <div class='w-full h-fit flex flex-col gap-2 pt-6 pb-4 border-b border-base-content/20'>
            <span class='text-base-content/50 text-sm font-semibold uppercase'>
              Total a pagar
            </span>

            <strong class='text-3xl text-primary text-nowrap overflow-x-auto scrollbar-thin'>
              {displayTotal}
            </strong>
          </div>

          {/* Pagos y vuelto */}
          <div class='w-full h-fit flex flex-col gap-2 py-6'>
            {paymentSummary}
          </div>

          {/* Acciones de guardado */}
          <div class='w-full h-fit flex flex-col gap-2 py-6 mt-auto border-t border-base-content/20'>
            {saveActions}
          </div>
        </div>
      </div>
    </dialog>
  )
}
