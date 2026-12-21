import { link } from '@/models/link'
import { scanProductCode } from '@/lib/products/scanProductCode'
import { v4 as editorId } from 'uuid'
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { createProductDraft, getProductPayload, getBatchErrors, isEmptyDraft, validateProductDraft, type ProductDraft } from '@/lib/products/productDraft'
import type { ProductCreationResult } from '@/lib/api'
import type { PendingProduct } from '@/types/products/pendingProductTypes'
import { addPendingProduct, getPendingProduct, getPendingProducts } from '@/lib/products/pendingProducts'
import { submitPendingProduct } from '@/lib/products/productSubmission'
import { createDraftPersistence } from '@/lib/products/productDraftLifecycle'
import { getProductDraft, deleteProductDraft } from '@/lib/products/productDrafts'
import { getSessionDraftId, setSessionDraftId } from '@/lib/products/productDraftSession'
import type { SavedProductDraft } from '@/types/products/productDraftTypes'


export type ProductCreationMode = 'individual' | 'batch'
type Dialog = { kind: 'codes' | 'images'; id: string } | { kind: 'review' | 'discard' }

export function useProductCreation () {
  const [mode, setMode] = useState<ProductCreationMode>('individual')
  const [individual, setIndividual] = useState(createProductDraft)
  const [batch, setBatch] = useState(() => [createProductDraft(), createProductDraft(), createProductDraft()])
  const [attempted, setAttempted] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState<ProductCreationResult | null>(null)
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [pendingProducts, setPendingProducts] = useState<PendingProduct[]>([])
  const [recovering, setRecovering] = useState(true)
  const [recoveryFailed, setRecoveryFailed] = useState(false)
  const individualRef = useRef(individual)
  const persistence = useRef<ReturnType<typeof createDraftPersistence> | null>(null)
  const [createdWithoutImages, setCreatedWithoutImages] = useState(false)

  const activeBatch = useMemo(() => batch.filter((draft) => !isEmptyDraft(draft)), [batch])
  const batchErrors = useMemo(() => getBatchErrors(activeBatch), [activeBatch])
  const individualErrors = validateProductDraft(individual)
  const active = mode === 'individual' ? [individual] : activeBatch
  const hasErrors = mode === 'individual' ? Object.keys(individualErrors).length > 0 : [...batchErrors.values()].some((errors) => Object.keys(errors).length > 0)
  const locked = recovering || recoveryFailed || saving || result?.status === 'created' || result?.status === 'unknown'
  const editing = dialog && 'id' in dialog ? batch.find((draft) => draft.id === dialog.id) : undefined

  useEffect(() => {
    const element = dialogRef.current
    if (dialog && element && !element.open) element.showModal()
    if (!dialog && element?.open) element.close()
  }, [dialog])

  function recoverProduct (pending: PendingProduct) {
    setSessionDraftId(pending.id)
    persistence.current = null
    individualRef.current = pending.draft

    setMode('individual')
    setIndividual(pending.draft)
    setAttempted(false)
    setNotice('')
    setResult({
      status: 'unknown',
      message: 'Este producto está pendiente de confirmación'
    })
  }

  useEffect(() => {
    async function initialize () {
      try {
        const sessionId = getSessionDraftId()
        const pending = await getPendingProducts()

        setPendingProducts(pending)

        const operation = pending.find((product) => product.id === sessionId)

        if (operation) {
          recoverProduct(operation)
          return
        }

        if (sessionId) {
          const draft = await getProductDraft(sessionId)

          if (draft) {
            startDraft(draft, true)
            return
          }
        }

        if (!sessionId && pending.length) {
          recoverProduct(pending[0])
          return
        }

        startNewDraft()
      } catch {
        setRecoveryFailed(true)
        setNotice('No se pudieron recuperar los datos locales. Recarga la página.')
      } finally {
        setRecovering(false)
      }
    }

    void initialize()
  }, [])
  
  async function sendProduct (pending: PendingProduct, retry = false) {
    const response = await submitPendingProduct(pending, retry)

    setCreatedWithoutImages(response.status === 'created' && !pending.sendImages && pending.draft.images.length > 0)

    if (retry && response.status === 'rejected') {
      setResult({
        status: 'unknown',
        message: response.message
      })

      return
    }

    if (response.status !== 'unknown') {
      setPendingProducts((previous) => previous.filter(
        (product) => product.id !== pending.id
      ))
    }

    setResult(response)
  }

  function changeMode (nextMode: ProductCreationMode) {
    if (submitting.current || recovering || recoveryFailed || result?.status === 'unknown') return
    setMode(nextMode)
    setAttempted(false)
    setNotice('')
  }

  function updateBatchDraft (id: string, changes: Partial<ProductDraft>) {
    setBatch((previous) => previous.map((draft) => draft.id === id ? { ...draft, ...changes } : draft))
  }

  function updateIndividual (changes: Partial<ProductDraft>) {
    if (submitting.current || locked) return

    const updated = {
      ...individualRef.current,
      ...changes
    }

    individualRef.current = updated

    setIndividual(updated)
    setResult(null)

    persistence.current?.save(updated)
  }

  useLayoutEffect(() => {
    if (mode !== 'individual' || locked) return
    return link.bindProduct(editorId(), (value, target) => {
      if (submitting.current || individualRef.current.id !== individual.id) throw new Error('El producto cambió.')
      const changes = scanProductCode(individualRef.current, value, target)
      updateIndividual(changes)
      return (changes.mainCode ? 'Principal · ' : 'Secundario · ') + value
    })
  }, [mode, locked, individual.id])

  async function saveIndividual () {
    if (submitting.current || locked) return

    const draft = individualRef.current

    setAttempted(true)
    if (Object.keys(validateProductDraft(draft)).length) return

    submitting.current = true
    setSaving(true)
    setDialog(null)
    setResult(null)
    setNotice('')

    try {
      await persistence.current?.flush()

      const pending: PendingProduct = {
        id: draft.id,
        createdAt: new Date().toISOString(),
        draft,
        payload: getProductPayload(draft),
        sendImages: true
      }

      await addPendingProduct(pending)
      setPendingProducts((previous) => [...previous, pending])

      await sendProduct(pending)
    } catch {
      setNotice('No se pudo preparar la operación en el almacenamiento local.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
    
  async function retryIndividual () {
    if (submitting.current || recovering || recoveryFailed) return

    submitting.current = true
    setSaving(true)
    setNotice('')

    try {
      const pending = await getPendingProduct(individualRef.current.id)

      if (!pending) {
        setNotice('No se encontró la operación pendiente.')
        return
      }

      await sendProduct(pending, true)
    } catch {
      setNotice('No se pudo recuperar la operación pendiente.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  async function resetIndividual () {
    if (submitting.current || result?.status === 'unknown') return

    submitting.current = true
    setSaving(true)

    try {
      await persistence.current?.flush(true)
      await deleteProductDraft(individualRef.current.id)

      startNewDraft()

      setAttempted(false)
      setResult(null)
      setNotice('')
      setDialog(null)
    } catch {
      setNotice('No se pudo eliminar el borrador local.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  function review () {
    if (mode === 'individual' && locked) return
    setAttempted(true)
    setNotice('')
    if (!active.length) {
      setNotice('Agrega al menos un producto para continuar.')
      return
    }
    if (hasErrors) return
    if (mode === 'individual' && !individual.images.length) void saveIndividual()
    else setDialog({ kind: 'review' })
  }

  async function discard () {
    if (mode === 'individual') {
      if (locked) return

      await resetIndividual()
      return
    }

    setBatch([createProductDraft(), createProductDraft(), createProductDraft()])
    setAttempted(false)
    setNotice('')
    setDialog(null)
  }

  function startDraft (draft: SavedProductDraft, persisted: boolean) {
    setSessionDraftId(draft.id)

    persistence.current = createDraftPersistence(draft, persisted, () => {
      setNotice('No se pudieron guardar los cambios localmente.')
    })

    individualRef.current = draft.data
    setIndividual(draft.data)
  }

  function startNewDraft () {
    const data = createProductDraft()
    const now = new Date().toISOString()

    startDraft({
      id: data.id,
      createdAt: now,
      updatedAt: now,
      data
    }, false)
  }


  return {
    mode, individual, batch, attempted, dialog, notice, result, saving, dialogRef, pendingProducts,
    recovering, recoveryFailed, createdWithoutImages, active, batchErrors, individualErrors, hasErrors,
    locked, editing, changeMode, updateBatchDraft, updateIndividual, saveIndividual, retryIndividual,
    resetIndividual, review, discard, recoverProduct, setBatch, setDialog
  }
}

export type ProductCreationController = ReturnType<typeof useProductCreation>
