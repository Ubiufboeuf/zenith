import { saleDocument } from '@/lib/print/actions'
import { loadSale } from '@/lib/print/loadSale'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { useMobileStore } from '@/stores/mobileStore'
import type { TargetedMouseEvent } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { v4 } from 'uuid'
import { convertToCurrency, getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { calculatePaymentsTotal } from '@/lib/sales/newSaleUtils'
import { checkout, retryPendingSaleByDraftId } from '@/lib/sales/checkout'
import { SaleResultUnknownError } from '@/lib/api'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { clearSessionDraftId } from '@/lib/sales/saleDraftSession'
import { fromMinorUnits } from '@/utils/currencies'


export type SaveStatus = 'idle' | 'loading' | 'success' | 'uncertain'

interface Props {
  beforeCheckout: () => Promise<void>
}

export function useCheckoutModal ({ beforeCheckout }: Props) {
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
  const [retrying, setRetrying] = useState(false)
  const pendingDraft = useRef<string | undefined>(undefined)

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
    if (saveLock.current || saveStatus !== 'idle') return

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
    if (saveLock.current || saveStatus !== 'idle' || notEnoughPayments || !canCheckout) return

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
        pendingDraft.current = draftId
        saveLock.current = false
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

  async function handleRetry () {
    if (saveLock.current || saveStatus !== 'uncertain' || !pendingDraft.current) return
    const draftId = pendingDraft.current
    saveLock.current = true
    setRetrying(true)
    setSaveError('')
    try {
      const result = await retryPendingSaleByDraftId(draftId)
      setSavedId(result.saleId)
      try { clearSessionDraftId(draftId) } catch (error) { console.error(error) }
      setSaveStatus('success')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo confirmar la venta')
    } finally {
      saveLock.current = false
      setRetrying(false)
    }
  }

  function leavePending () {
    if (!saveLock.current && saveStatus === 'uncertain') location.reload()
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


  return {
    modalRef, isMobile, payments, displayTotal, displayPaymentsAmount, displayRest, rest, restTitle,
    hasResidualRest, notEnoughPayments, canCheckout, isLocked, saveStatus, saveError, savedId, busy,
    documentError, handleDocument, exit, handleClose, handleExitModal, createPayment, handleSave, retrying, handleRetry, leavePending
  }
}

export type CheckoutController = ReturnType<typeof useCheckoutModal>
