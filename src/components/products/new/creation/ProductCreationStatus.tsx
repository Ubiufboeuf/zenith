import type { ProductCreationController } from '@/hooks/products/useProductCreation'
import { API_URL } from '@/constants/envConstants'
import { isEmptyDraft } from '@/lib/products/productDraft'
import { Button } from '@/components/ui/Button'

export function ProductCreationStatus ({ controller }: { controller: ProductCreationController }) {
  const { mode, result, saving, createdWithoutImages, individual, pendingProducts, recoverProduct, notice } = controller

  return <>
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
  </>
}
