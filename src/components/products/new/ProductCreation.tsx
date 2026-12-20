import { link } from '@/models/link'
import { scanProductCode } from '@/lib/products/scanProductCode'
import { v4 as editorId } from 'uuid'
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { createProductDraft, getProductPayload, getBatchErrors, isEmptyDraft, validateProductDraft, type ProductDraft } from '@/lib/products/productDraft'
import { API_URL } from '@/constants/envConstants'
import type { ProductCreationResult } from '@/lib/api'
import type { PendingProduct } from '@/types/products/pendingProductTypes'
import { addPendingProduct, getPendingProduct, getPendingProducts } from '@/lib/products/pendingProducts'
import { submitPendingProduct } from '@/lib/products/productSubmission'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconBoxes, IconPackage, IconSave, IconX } from '@/components/ui/Icons'
import { ProductIndividual } from './ProductIndividual'
import { ProductBatch } from './ProductBatch'
import { ProductCodesEditor } from './ProductCodesEditor'
import { ProductImagesEditor } from './ProductImagesEditor'
import { createDraftPersistence } from '@/lib/products/productDraftLifecycle'
import { getProductDraft, deleteProductDraft } from '@/lib/products/productDrafts'
import { getSessionDraftId, setSessionDraftId } from '@/lib/products/productDraftSession'
import type { SavedProductDraft } from '@/types/products/productDraftTypes'

type Mode = 'individual' | 'batch'
type Dialog = { kind: 'codes' | 'images'; id: string } | { kind: 'review' | 'discard' }

export function ProductCreation () {
  const [mode, setMode] = useState<Mode>('individual')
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

  function changeMode (nextMode: Mode) {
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

  return (
    <div class={`flex flex-col gap-5 w-full mx-auto min-w-0 ${mode === 'individual' ? 'max-w-6xl' : ''}`}>
      <div class='grid grid-cols-2 gap-2 p-1 rounded-xl border border-base-content/15 bg-base-100 max-w-xl'>
        <button type='button' disabled={saving || recovering || recoveryFailed || result?.status === 'unknown'} aria-pressed={mode === 'individual'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'individual' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('individual')}><Icon class='size-5 shrink-0'><IconPackage /></Icon><span><span class='block font-semibold text-sm'>Individual</span><span class='hidden sm:block text-xs opacity-70'>Un artículo a la vez</span></span></button>
        <button type='button' disabled={saving || recovering || recoveryFailed || result?.status === 'unknown'} aria-pressed={mode === 'batch'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'batch' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('batch')}><Icon class='size-5 shrink-0'><IconBoxes /></Icon><span><span class='block font-semibold text-sm'>Por lotes</span><span class='hidden sm:block text-xs opacity-70'>Tabla o importación</span></span></button>
      </div>
      { attempted && hasErrors && <div class='alert alert-error alert-soft text-sm'>Revisa los campos marcados antes de continuar.</div> }
      { mode === 'individual' ? (
        <fieldset disabled={locked} class='min-w-0'>
          <ProductIndividual draft={individual} errors={attempted ? individualErrors : {}} onChange={updateIndividual} />
        </fieldset>
      ) : (
        <ProductBatch drafts={batch} errors={batchErrors} showErrors={attempted} onChange={setBatch} onEdit={(id, kind) => setDialog({ id, kind })} />
      ) }
      { mode === 'individual' && result && (
        <div role='status' class={`alert alert-soft text-sm ${result.status === 'created' ? 'alert-success' : result.status === 'unknown' ? 'alert-warning' : 'alert-error'}`}>
          <div class='flex flex-col gap-1'>
            <span>{result.message}</span>
            { result.status === 'created' && createdWithoutImages && <span>El producto se guardó sin imágenes.</span> }
            { result.status !== 'rejected' && (
              <a class='link' href={`${API_URL}/products/${individual.id}?include=codes`} target='_blank' rel='noreferrer'>Consultar producto en Aegis</a>
            ) }
            { result.status === 'unknown' && (
              <span>
                Los datos se conservaron localmente.
                Puedes reintentar la operación sin crear productos duplicados.
              </span>
            ) }
          </div>
        </div>
      ) }
      { !saving && pendingProducts.length > 0 &&
        (result?.status === 'unknown' || result?.status === 'created' || isEmptyDraft(individual)) && (
          <div class='flex flex-col gap-2'>
            { pendingProducts
              .filter((product) => product.id !== individual.id)
              .map((product) => (
                <Button
                  key={product.id}
                  fill='outline'
                  onClick={() => recoverProduct(product)}
                >
                  Recuperar: {product.draft.title}
                </Button>
              ))
            }
          </div>
        )
      }
      { notice && <div class='alert alert-info alert-soft text-sm' role='status'>{notice}</div> }
      <div class='sticky bottom-0 z-10 flex flex-wrap gap-3 items-center justify-between py-3 bg-base-200 border-t border-base-content/15'>
        <span class='text-xs text-base-content/50'>{mode === 'individual' ? 'Las imágenes son opcionales.' : 'Preparación de lotes · El guardado aún no está disponible.'}</span>
        <div class='flex gap-2 ml-auto'>
          { mode === 'individual' && result?.status === 'created' ? (
            <Button color='primary' onClick={resetIndividual}>Crear otro producto</Button>
          ) : mode === 'individual' && result?.status === 'unknown' ? (
            <Button color='primary' disabled={saving} onClick={retryIndividual}>
              { saving ? 'Reintentando…' : 'Reintentar' }
            </Button>
          ) : (
            <>
              <Button fill='ghost' disabled={mode === 'individual' && locked} onClick={() => setDialog({ kind: 'discard' })}>Cancelar</Button>
              <Button color='primary' disabled={mode === 'individual' && locked} onClick={review}><Icon class='size-4'><IconSave /></Icon>{mode === 'individual' ? saving ? 'Creando…' : 'Crear producto' : 'Revisar productos'}</Button>
            </>
          ) }
        </div>
      </div>
      <dialog ref={dialogRef} class='modal' onCancel={(event) => { event.preventDefault(); setDialog(null) }}>
        { dialog && <div class='modal-box max-w-xl flex flex-col gap-4'>
          <div class='flex items-center justify-between gap-3'>
            <h2 class='font-semibold text-lg'>{editing ? editing.title || 'Producto sin título' : dialog.kind === 'review' ? 'Revisar productos' : '¿Descartar los cambios?'}</h2>
            <Button fill='ghost' shape='square' size='sm' title='Cerrar' onClick={() => setDialog(null)}><Icon class='size-4'><IconX /></Icon></Button>
          </div>
          { editing && dialog.kind === 'codes' && <ProductCodesEditor codes={editing.codes} error={batchErrors.get(editing.id)?.codes} onChange={(codes) => updateBatchDraft(editing.id, { codes })} /> }
          { editing && dialog.kind === 'images' && (
            <ProductImagesEditor
              images={editing.images}
              error={batchErrors.get(editing.id)?.images}
              onChange={(images) => updateBatchDraft(editing.id, { images })}
            />
          ) }
          { dialog.kind === 'review' && <>
            <div class='grid grid-cols-3 gap-2 text-center bg-base-200 rounded-lg p-3'>
              <div><strong class='block text-xl'>{active.length}</strong><span class='text-xs text-base-content/60'>Productos</span></div>
              <div><strong class='block text-xl'>{active.reduce((total, draft) => total + draft.codes.length + Number(!!draft.mainCode.trim()), 0)}</strong><span class='text-xs text-base-content/60'>Códigos</span></div>
              <div><strong class='block text-xl'>{active.reduce((total, draft) => total + draft.images.length, 0)}</strong><span class='text-xs text-base-content/60'>Imágenes</span></div>
            </div>
            <div class='max-h-56 overflow-y-auto divide-y divide-base-content/10'>{active.map((draft) => <div key={draft.id} class='flex justify-between items-center gap-3 py-2 text-sm'><span class='min-w-0 truncate'>{draft.title}</span><span class='shrink-0 text-base-content/65'>{draft.saleCurrency} {draft.salePrice}</span></div>)}</div>
            <p class='text-xs text-base-content/60'>{mode === 'individual' ? 'Las imágenes adjuntas se optimizarán automáticamente.' : 'El guardado de lotes aún no está disponible. Los productos permanecen en la tabla.'}</p>
          </> }
          { dialog.kind === 'discard' && <p class='text-sm text-base-content/70'>Se perderán los datos de la modalidad actual. La otra modalidad conservará sus cambios.</p> }
          <div class='flex gap-2 justify-end'>
            <Button fill='ghost' onClick={() => setDialog(null)}>{editing ? 'Cerrar' : 'Volver'}</Button>
            { dialog.kind === 'discard' && <Button color='error' onClick={discard}>Descartar</Button> }
            { dialog.kind === 'review' && mode === 'individual' && <Button color='primary' onClick={saveIndividual}>Confirmar creación</Button> }
          </div>
        </div> }
      </dialog>
    </div>
  )
}
