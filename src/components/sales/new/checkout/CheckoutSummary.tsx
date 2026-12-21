import type { CheckoutController } from '@/hooks/sales/useCheckoutModal'

export function CheckoutSummary ({ controller }: { controller: CheckoutController }) {
  const { displayPaymentsAmount, rest, displayRest, restTitle, hasResidualRest } = controller

  return (
    <>
      <div class='w-full h-fit flex items-center justify-between gap-2 flex-wrap'>
        <span class='text-base-content/50'>
          Suma de pagos
        </span>

        <span class='font-semibold'>
          {displayPaymentsAmount}
        </span>
      </div>

      <div class={`${rest >= 0 ? 'ok' : ''} w-full h-fit flex items-center justify-between gap-2 flex-wrap text-error [.ok]:text-accent`}>
        <span>
          {rest < 0 ? 'Faltan' : 'Vuelto'}
        </span>

        <span class='font-semibold' title={restTitle}>
          {displayRest}{hasResidualRest ? '...' : ''}
        </span>
      </div>
    </>
  )


}
