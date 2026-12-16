import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { createProductDraft, getProductPayload, getBatchErrors, isEmptyDraft, validateProductDraft, type ProductDraft } from '@/lib/products/productDraft'
import { API_URL } from '@/constants/envConstants'
import { createProduct, type ProductCreationResult } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconArrowLeft, IconBoxes, IconPackage, IconSave, IconX } from '@/components/ui/Icons'
import { ProductIndividual } from './ProductIndividual'
import { ProductBatch } from './ProductBatch'
import { ProductCodesEditor } from './ProductCodesEditor'
import { ProductImagesEditor } from './ProductImagesEditor'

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

  const activeBatch = useMemo(() => batch.filter((draft) => !isEmptyDraft(draft)), [batch])
  const batchErrors = useMemo(() => getBatchErrors(activeBatch), [activeBatch])
  const individualErrors = validateProductDraft(individual)
  const active = mode === 'individual' ? [individual] : activeBatch
  const hasErrors = mode === 'individual' ? Object.keys(individualErrors).length > 0 : [...batchErrors.values()].some((errors) => Object.keys(errors).length > 0)
  const locked = saving || result?.status === 'created' || result?.status === 'unknown'
  const editing = dialog && 'id' in dialog ? batch.find((draft) => draft.id === dialog.id) : undefined

  useEffect(() => {
    const element = dialogRef.current
    if (dialog && element && !element.open) element.showModal()
    if (!dialog && element?.open) element.close()
  }, [dialog])

  function changeMode (nextMode: Mode) {
    if (submitting.current) return
    setMode(nextMode)
    setAttempted(false)
    setNotice('')
  }

  function updateBatchDraft (id: string, changes: Partial<ProductDraft>) {
    setBatch((previous) => previous.map((draft) => draft.id === id ? { ...draft, ...changes } : draft))
  }

  function updateIndividual (changes: Partial<ProductDraft>) {
    if (submitting.current || locked) return
    setIndividual((previous) => ({ ...previous, ...changes }))
    setResult(null)
  }

  async function saveIndividual () {
    if (submitting.current || locked) return
    setAttempted(true)
    if (Object.keys(validateProductDraft(individual)).length) return

    submitting.current = true
    setSaving(true)
    setDialog(null)
    setResult(null)

    try {
      const result = await createProduct(getProductPayload(individual))
      setResult(result)
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  function resetIndividual () {
    setIndividual(createProductDraft())
    setAttempted(false)
    setResult(null)
    setNotice('')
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

  function discard () {
    if (mode === 'individual') {
      if (locked) return
      resetIndividual()
    } else setBatch([createProductDraft(), createProductDraft(), createProductDraft()])
    setAttempted(false)
    setNotice('')
    setDialog(null)
  }

  return (
    <div class={`flex flex-col gap-5 w-full mx-auto min-w-0 ${mode === 'individual' ? 'max-w-6xl' : ''}`}>
      <div class='flex items-start gap-3'>
        <a href='/products' class='btn btn-ghost btn-square btn-sm mt-1' title='Volver al catálogo'><Icon class='size-5'><IconArrowLeft /></Icon></a>
        <div class='flex flex-col gap-1'><span class='text-xs text-base-content/50'>Catálogo / Productos</span><h1 class='text-2xl font-semibold'>Nuevo producto</h1><p class='text-sm text-base-content/60'>Incorpora artículos a tu inventario.</p></div>
      </div>
      <div class='grid grid-cols-2 gap-2 p-1 rounded-xl border border-base-content/15 bg-base-100 max-w-xl'>
        <button type='button' disabled={saving} aria-pressed={mode === 'individual'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'individual' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('individual')}><Icon class='size-5 shrink-0'><IconPackage /></Icon><span><span class='block font-semibold text-sm'>Individual</span><span class='hidden sm:block text-xs opacity-70'>Un artículo a la vez</span></span></button>
        <button type='button' disabled={saving} aria-pressed={mode === 'batch'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'batch' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('batch')}><Icon class='size-5 shrink-0'><IconBoxes /></Icon><span><span class='block font-semibold text-sm'>Por lotes</span><span class='hidden sm:block text-xs opacity-70'>Tabla o importación</span></span></button>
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
            { result.status === 'created' && individual.images.length > 0 && <span>El producto se guardó sin imágenes.</span> }
            { result.status !== 'rejected' && (
              <a class='link' href={`${API_URL}/products/${individual.id}?include=codes`} target='_blank' rel='noreferrer'>Consultar producto en Aegis</a>
            ) }
            { result.status === 'unknown' && <span>Comprueba si existe antes de volver a crear el producto. ID: {individual.id}</span> }
          </div>
        </div>
      ) }
      { notice && <div class='alert alert-info alert-soft text-sm' role='status'>{notice}</div> }
      <div class='sticky bottom-0 z-10 flex flex-wrap gap-3 items-center justify-between py-3 bg-base-200 border-t border-base-content/15'>
        <span class='text-xs text-base-content/50'>{mode === 'individual' ? 'Las imágenes todavía no se almacenan.' : 'Preparación de lotes · El guardado aún no está disponible.'}</span>
        <div class='flex gap-2 ml-auto'>
          { mode === 'individual' && result?.status === 'created' ? (
            <Button color='primary' onClick={resetIndividual}>Crear otro producto</Button>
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
          { editing && dialog.kind === 'images' && <ProductImagesEditor images={editing.images} onChange={(images) => updateBatchDraft(editing.id, { images })} /> }
          { dialog.kind === 'review' && <>
            <div class='grid grid-cols-3 gap-2 text-center bg-base-200 rounded-lg p-3'>
              <div><strong class='block text-xl'>{active.length}</strong><span class='text-xs text-base-content/60'>Productos</span></div>
              <div><strong class='block text-xl'>{active.reduce((total, draft) => total + draft.codes.length + Number(!!draft.mainCode.trim()), 0)}</strong><span class='text-xs text-base-content/60'>Códigos</span></div>
              <div><strong class='block text-xl'>{active.reduce((total, draft) => total + draft.images.length, 0)}</strong><span class='text-xs text-base-content/60'>Imágenes</span></div>
            </div>
            <div class='max-h-56 overflow-y-auto divide-y divide-base-content/10'>{active.map((draft) => <div key={draft.id} class='flex justify-between items-center gap-3 py-2 text-sm'><span class='min-w-0 truncate'>{draft.title}</span><span class='shrink-0 text-base-content/65'>{draft.saleCurrency} {draft.salePrice}</span></div>)}</div>
            <p class='text-xs text-base-content/60'>{mode === 'individual' ? 'Las imágenes todavía no se almacenan. Si continúas, el producto se creará sin imágenes.' : 'El guardado de lotes aún no está disponible. Los productos permanecen en la tabla.'}</p>
          </> }
          { dialog.kind === 'discard' && <p class='text-sm text-base-content/70'>Se perderán los datos de la modalidad actual. La otra modalidad conservará sus cambios.</p> }
          <div class='flex gap-2 justify-end'>
            <Button fill='ghost' onClick={() => setDialog(null)}>{editing ? 'Cerrar' : 'Volver'}</Button>
            { dialog.kind === 'discard' && <Button color='error' onClick={discard}>Descartar</Button> }
            { dialog.kind === 'review' && mode === 'individual' && <Button color='primary' onClick={saveIndividual}>Crear sin imágenes</Button> }
          </div>
        </div> }
      </dialog>
    </div>
  )
}
