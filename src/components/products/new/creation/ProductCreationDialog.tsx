import type { ProductCreationController } from '@/hooks/products/useProductCreation'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconX } from '@/components/ui/Icons'
import { ProductCodesEditor } from '../ProductCodesEditor'
import { ProductImagesEditor } from '../ProductImagesEditor'

export function ProductCreationDialog ({ controller }: { controller: ProductCreationController }) {
  const { dialogRef, dialog, setDialog, editing, batchErrors, updateBatchDraft, active, mode, discard, saveIndividual } = controller

  return (
    <dialog ref={dialogRef} class='modal' onCancel={(event) => { event.preventDefault(); setDialog(null) }}>
      { dialog && <div class='modal-box max-w-xl flex flex-col gap-4'>
        <div class='flex items-center justify-between gap-3'>
          <h2 class='font-semibold text-lg'>{editing ? editing.title || 'Producto sin título' : dialog.kind === 'review' ? 'Revisar productos' : '¿Descartar los cambios?'}</h2>
          <Button fill='ghost' shape='square' size='sm' title='Cerrar' onClick={() => setDialog(null)}><Icon class='size-4'><IconX /></Icon></Button>
        </div>
        { editing && dialog.kind === 'codes' && <ProductCodesEditor codes={editing.codes} error={batchErrors.get(editing.id)?.codes} onChange={(codes) => updateBatchDraft(editing.id, { codes })} /> }
        { editing && dialog.kind === 'images' && (
          <ProductImagesEditor<never>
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
  )
}
