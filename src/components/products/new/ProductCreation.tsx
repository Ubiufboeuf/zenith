import { useProductCreation } from '@/hooks/products/useProductCreation'
import { ProductIndividual } from './ProductIndividual'
import { ProductBatch } from './ProductBatch'
import { ProductCreationMode } from './creation/ProductCreationMode'
import { ProductCreationStatus } from './creation/ProductCreationStatus'
import { ProductCreationFooter } from './creation/ProductCreationFooter'
import { ProductCreationDialog } from './creation/ProductCreationDialog'

export function ProductCreation () {
  const controller = useProductCreation()
  const { mode, attempted, hasErrors, locked, individual, individualErrors, updateIndividual, batch, batchErrors, setBatch, setDialog } = controller

  return (
    <div class={`flex flex-col gap-5 w-full mx-auto min-w-0 ${mode === 'individual' ? 'max-w-6xl' : ''}`}>
      <ProductCreationMode controller={controller} />
      { attempted && hasErrors && <div class='alert alert-error alert-soft text-sm'>Revisa los campos marcados antes de continuar.</div> }
      { mode === 'individual' ? (
        <fieldset disabled={locked} class='min-w-0'>
          <ProductIndividual draft={individual} errors={attempted ? individualErrors : {}} onChange={updateIndividual} />
        </fieldset>
      ) : (
        <ProductBatch drafts={batch} errors={batchErrors} showErrors={attempted} onChange={setBatch} onEdit={(id, kind) => setDialog({ id, kind })} />
      ) }
      <ProductCreationStatus controller={controller} />
      <ProductCreationFooter controller={controller} />
      <ProductCreationDialog controller={controller} />
    </div>
  )
}
