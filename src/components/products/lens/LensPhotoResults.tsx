import type { ProductLensController } from '@/hooks/lens/useProductLens'
import type { ProductLensProps } from '@/types/lensTypes'
import { LensResult } from './LensResult'
import { LensTeachProduct } from './LensTeachProduct'

export function LensPhotoResults ({ controller, options }: { controller: ProductLensController, options: ProductLensProps }) {
  const { preview, warning, busy, teaching, searching, loadingCatalog, notice, text, hits, hasVector, term, setTerm, results, saved, products, select, teach, forget, toggleTeaching } = controller

  return <div class='mx-auto w-full max-w-md flex flex-col gap-3'>
    <div class='flex items-center gap-3'>
      {preview && <img src={preview} class='size-20 rounded-lg object-contain bg-base-100' alt='Consulta' />}
      <button type='button' class='btn btn-soft flex-1' onClick={options.retry}>Otra foto</button>
    </div>
    {warning && <p class='text-warning text-sm'>{warning}</p>}
    <div role='status'>{busy || (!teaching && searching) ? 'Analizando imagen y leyendo etiqueta…' : loadingCatalog ? 'Leyendo catálogo…' : notice}</div>
    {!busy && (teaching || !searching) && !loadingCatalog && <>
      {text && hits.some(hit => hit.lexical) && <details><summary>Texto leído · {text.replace(/\s+/g, ' ').slice(0, 42)}</summary><p>{text}</p></details>}
      {!teaching && hits.length > 0 && <section class='flex flex-col gap-2'>
        <h3>{hits[0].score < .45 || (hits[1] && hits[0].score - hits[1].score < .07) ? 'Posibles coincidencias · verificá el modelo' : 'Mejor coincidencia'}</h3>
        {hits.map((hit, index) => <LensResult key={hit.product.id} hit={hit} index={index} options={options} select={select} />)}
      </section>}
      {preview && !hits.length && !notice && !teaching && <p>Sin coincidencias claras. Probá con el modelo visible o enseñale esta foto a Lens.</p>}
      {hasVector && <button type='button' class='btn btn-soft' onClick={toggleTeaching}>{teaching ? 'Cancelar' : 'Enseñar esta foto a Lens'}</button>}
      {hasVector && teaching && <LensTeachProduct term={term ?? ''} setTerm={setTerm} results={results} searching={searching} choose={teach} />}
      {saved.length > 0 && <details>
        <summary>Referencias locales ({saved.length})</summary>
        {saved.map(reference => <button key={reference.id} class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto' type='button' onClick={() => forget(reference)}>{products.find(p => p.id === reference.id)?.title}<strong>Olvidar</strong></button>)}
      </details>}
    </>}
  </div>
}
