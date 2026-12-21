import type { ProductLensController } from '@/hooks/lens/useProductLens'
import type { ProductLensProps } from '@/types/lensTypes'
import { LensResult } from './LensResult'

export function LensLiveResults ({ controller, options }: { controller: ProductLensController, options: ProductLensProps }) {
  const { notice, products, loadingCatalog, hits, warning, searching, select } = controller

  return <div class='grid gap-2 text-sm'>
    {!options.disabled && <>
      {notice && <span>{notice}</span>}
      {!notice && !products.length && <span>{loadingCatalog ? 'Leyendo catálogo…' : 'Sin productos disponibles'}</span>}
      {!notice && products.length > 0 && !hits.length && <span>Buscando coincidencias…</span>}
      {warning && <span class='text-warning'>{warning}</span>}
      {!searching && hits.slice(0, 3).map((hit, index) => <LensResult key={hit.product.id} hit={hit} index={index} options={options} select={select} />)}
    </>}
  </div>
}
