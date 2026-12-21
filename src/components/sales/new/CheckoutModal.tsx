import { MobileCheckout } from '@/components/responsive/MobileCheckout'
import { useCheckoutModal } from '@/hooks/sales/useCheckoutModal'
import { CheckoutPayment } from './checkout/CheckoutPayment'
import { CheckoutSummary } from './checkout/CheckoutSummary'
import { CheckoutActions } from './checkout/CheckoutActions'
import { DesktopCheckout } from './checkout/DesktopCheckout'

export function CheckoutModal ({ beforeCheckout }: { beforeCheckout: () => Promise<void> }) {
  const controller = useCheckoutModal({ beforeCheckout })
  const { payments, isMobile, modalRef, displayTotal, isLocked, handleClose, createPayment } = controller

  const paymentCards = payments.map((payment, idx) => (
    <CheckoutPayment
      key={`checkout-payment-${payment.id}`}
      payment={payment}
      idx={idx}
      mobile={isMobile}
    />
  ))

  const paymentSummary = <CheckoutSummary controller={controller} />
  const saveActions = <CheckoutActions controller={controller} />

  if (isMobile) {
    return (
      <MobileCheckout
        modalRef={modalRef}
        displayTotal={displayTotal}
        isLocked={isLocked}
        paymentCards={paymentCards}
        paymentSummary={paymentSummary}
        saveActions={saveActions}
        onClose={handleClose}
        onAddPayment={createPayment}
      />
    )
  }

  return <DesktopCheckout controller={controller} paymentCards={paymentCards} paymentSummary={paymentSummary} saveActions={saveActions} />
}
