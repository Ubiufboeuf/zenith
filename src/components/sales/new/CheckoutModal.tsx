import { saleDocument } from '@/lib/print/actions'
import { loadSale } from '@/lib/print/loadSale'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconDownload, IconPlus, IconPrinter, IconX } from '@/components/ui/Icons'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { useMobileStore } from '@/stores/mobileStore'
import { MobileCheckout } from '@/components/responsive/MobileCheckout'
import type { TargetedMouseEvent } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { CheckoutPayment } from './checkout/CheckoutPayment'
import { v4 } from 'uuid'
import { convertToCurrency, getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { SaveSale } from './checkout/SaveSale'
import { calculatePaymentsTotal } from '@/lib/sales/newSaleUtils'
import { checkout } from '@/lib/sales/checkout'
import { SaleResultUnknownError } from '@/lib/api'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { clearSessionDraftId } from '@/lib/sales/saleDraftSession'
import { fromMinorUnits } from '@/utils/currencies'

type SaveStatus = 'idle' | 'loading' | 'success' | 'uncertain'

interface Props {
  beforeCheckout: () => Promise<void>
}

export function CheckoutModal ({ beforeCheckout }: Props) {
  const modalRef = useRef<HTMLDialogElement>(null)
  const saveLock = useRef(false)
  const isMobile = useMobileStore((state) => state.isMobile)

  const ensureDraftId = useNewSaleStore((state) => state.ensureDraftId)

  const isCheckoutModalOpen = useNewSaleStore((state) => state.isCheckoutModalOpen)
  const closeCheckoutModal = useNewSaleStore((state) => state.closeCheckoutModal)

  const saleCurrency = useNewSaleStore((state) => state.currency)
  const total = useNewSaleStore((state) => state.total)
  const canCheckout = useNewSaleStore((state) => state.listedItems.some((item) => item.enabled))

  const payments = useNewSaleStore((state) => state.payments)
  const addPayment = useNewSaleStore((state) => state.addPayment)
  const setRest = useNewSaleStore((state) => state.setRest)

  const [savedId, setSavedId] = useState('')
  const [busy, setBusy] = useState(false)
  const [documentError, setDocumentError] = useState('')

  async function handleDocument (action: 'download' | 'print') {
    if (!savedId || busy) return
    setBusy(true)
    setDocumentError('')
    try {
      const doc = await saleDocument(await loadSale(savedId))
      doc[action]()
    } catch {
      setDocumentError('No se pudo preparar el comprobante. Podés reintentar sin repetir la venta.')
    } finally {
      setBusy(false)
    }
  }

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [saveError, setSaveError] = useState('')

  const paymentsAmount = calculatePaymentsTotal(payments)
  const rest = paymentsAmount - Number(total)
  const notEnoughPayments = rest < 0

  const displayTotal = getAmountToDisplayFromDefaultCurrency(total, saleCurrency)
  const displayPaymentsAmount = getAmountToDisplayFromDefaultCurrency(paymentsAmount, saleCurrency)
  const displayRest = getAmountToDisplayFromDefaultCurrency(Math.abs(rest), saleCurrency)

  const convertedRest = convertToCurrency(Math.abs(rest), DEFAULT_CURRENCY, saleCurrency)
  const hasResidualRest = rest !== 0 && Math.round(convertedRest) === 0
  const restTitle = `${String(fromMinorUnits(convertedRest)).replace('.', ',')} ${saleCurrency ?? DEFAULT_CURRENCY}`

  const isLocked = saveStatus !== 'idle'

  function exit () {
    location.href = '/sales'
  }

  function handleClose () {
    if (saveLock.current) return

    closeCheckoutModal()
  }

  function handleExitModal (
    event: TargetedMouseEvent<HTMLDialogElement>
  ) {
    if (event.currentTarget !== event.target) return

    handleClose()
  }

  function createPayment () {
    if (saveLock.current) return

    addPayment({
      id: v4(),
      amountPaid: 0,
      currency: DEFAULT_CURRENCY,
      paymentMethod: 'CASH'
    })
  }

  async function handleSave (exitAfterSave = false) {
    if (saveLock.current || notEnoughPayments || !canCheckout) return

    saveLock.current = true
    setSaveStatus('loading')
    setSaveError('')

    const draftId = ensureDraftId()

    try {
      await beforeCheckout()
      const result = await checkout(draftId)
      setSavedId(result.saleId)
    } catch (err) {
      console.error('Error al guardar:', err)

      setSaveError(
        err instanceof Error
          ? err.message
          : 'Error desconocido'
      )

      if (err instanceof SaleResultUnknownError) {
        setSaveStatus('uncertain')
        return
      }

      saveLock.current = false
      setSaveStatus('idle')
      return
    }

    try {
      clearSessionDraftId(draftId)
    } catch (error) {
      console.error(error)
    }

    setSaveStatus('success')

    if (exitAfterSave) {
      exit()
    }
  }

  useEffect(() => {
    const modal = modalRef.current
    if (!modal) return

    if (isCheckoutModalOpen && !modal.open) {
      modal.showModal()
    } else if (!isCheckoutModalOpen && modal.open) {
      modal.close()
    }
  }, [isCheckoutModalOpen, isMobile])

  useEffect(() => {
    setRest(rest)
  }, [rest, setRest])

  const paymentCards = payments.map((payment, idx) => (
    <CheckoutPayment
      key={`checkout-payment-${payment.id}`}
      payment={payment}
      idx={idx}
      mobile={isMobile}
    />
  ))

  const paymentSummary = (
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

  const saveActions = (
    <>
      { saveStatus === 'uncertain' ? (
        <>
          <div class='rounded-lg bg-warning/10 text-warning p-3 text-sm'>
            <p class='font-semibold mb-1'>
              No se pudo confirmar el guardado
            </p>

            <p>
              Revisá el historial antes de repetir la venta.
            </p>
          </div>

          <Button color='primary' onClick={exit}>
            Revisar ventas
          </Button>
        </>
      ) : (
        <>
           {documentError && <p role='alert' class='text-sm text-error'>{documentError}</p>}
          { saveError && (
            <div
              role='alert'
              class='rounded-lg bg-error/10 text-error p-3 text-sm'
            >
              {saveError}
            </div>
          ) }

          <div class='w-full flex items-center gap-2'>
            <Button
              fill='soft'
              shape='square'
              title='Imprimir'
              onClick={() => handleDocument('print')}
              disabled={saveStatus !== 'success' || !savedId || busy}
            >
              <Icon class='size-5'>
                <IconPrinter />
              </Icon>
            </Button>

            <Button
              fill='soft'
              shape='square'
              title='Descargar copia'
              onClick={() => handleDocument('download')}
              disabled={saveStatus !== 'success' || !savedId || busy}
            >
              <Icon class='size-5'>
                <IconDownload />
              </Icon>
            </Button>

            { saveStatus === 'success' ? (
              <Button
                color='secondary'
                fill='soft'
                class='flex-1'
                onClick={() => location.reload()}
              >
                <Icon class='size-5'>
                  <IconPlus />
                </Icon>

                <span>Nueva venta</span>
              </Button>
            ) : (
              <SaveSale
                color='secondary'
                fill='soft'
                class='flex-1'
                state={saveStatus}
                onSave={() => handleSave()}
                disabled={notEnoughPayments || isLocked || !canCheckout}
              >
                Guardar
              </SaveSale>
            ) }
          </div>

          { saveStatus === 'success' ? (
            <Button
              color='primary'
              class='w-full'
              onClick={exit}
            >
              Volver a ventas
            </Button>
          ) : (
            <SaveSale
              color='primary'
              class='w-full'
              state={saveStatus}
              onSave={() => handleSave(true)}
              disabled={notEnoughPayments || isLocked || !canCheckout}
            >
              Guardar y salir
            </SaveSale>
          ) }
        </>
      ) }
    </>
  )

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
