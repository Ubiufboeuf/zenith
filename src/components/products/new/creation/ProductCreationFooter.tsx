import type { ProductCreationController } from '@/hooks/products/useProductCreation'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconSave } from '@/components/ui/Icons'

export function ProductCreationFooter ({ controller }: { controller: ProductCreationController }) {
  const { mode, result, saving, locked, resetIndividual, retryIndividual, setDialog, review } = controller

  return (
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
  )
}
