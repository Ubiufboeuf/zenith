import { formatCurrency } from '@/utils/currencies'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { Lens, frame, encode, makeRanker, type Item, type Match, type Reference } from '@/lib/lens/engine'
import { recall, remember } from '@/lib/lens/catalog'
import { useCatalogSearch } from '@/hooks/useCatalogSearch'
import { getProducts } from '@/lib/api'
type Hit = ReturnType<ReturnType<typeof makeRanker>>[number]


export type LensOptions = {
  products?: Item[]
  label?: string
  onAdd?: (code: string, productId: string) => void
  disabled?: boolean
  onSelect?: (id: string) => boolean
}

export function ProductLens ({ products: provided, label, close, onAdd, disabled, onSelect, photo, retry, video }: LensOptions & {
  close: () => void
  retry: () => void
  photo?: Blob | HTMLCanvasElement
  video?: HTMLVideoElement
}) {
  const [remote, setRemote] = useState<Item[]>([])
  const [loadingCatalog, setLoadingCatalog] = useState(!provided)
  const products = provided ?? remote
  const engine = useMemo(() => new Lens(), [])
  const rank = useMemo(() => makeRanker(products), [products])
  const [saved, setSaved] = useState(() => recall(products))
  const [matches, setMatches] = useState<Match[]>([])
  const [notice, setNotice] = useState('')
  const [text, setText] = useState('')
  const [vector, setVector] = useState<Float32Array>()
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [term, setTerm] = useState<string>()
  const teaching = term !== undefined
  const [warning, setWarning] = useState('')
  const ranked = useMemo(() => rank(text, vector, saved, matches), [rank, text, vector, saved, matches])
  const textOnly = text.trim() && !ranked.some(hit => hit.similarity > .32) ? text.trim() : ''
  const { results, searching } = useCatalogSearch(products, term ?? textOnly)
  const hits = useMemo<Hit[]>(() => {
    if (teaching || !textOnly || searching || !results.length) return ranked
    return results.slice(0, 5).map(product => ({
      product, score: 0, similarity: 0, url: undefined, matched: ['Texto'], code: false, lexical: 1
    }))
  }, [teaching, textOnly, searching, results, ranked])

  useEffect(() => {
    if (!provided) {
      getProducts(engine.abort.signal).then(list => {
        if (!list) throw new Error()
        setRemote(list)
        setSaved(recall(list))
      }).catch(() => setNotice('No se pudo leer el catálogo de Aegis.')).finally(() => setLoadingCatalog(false))
    }
    if (photo) void analyze(photo)
    return () => engine.close()
  }, [])

  useEffect(() => {
    if (!video) return
    setVector(undefined)
    setText('')
    setMatches([])
    if (disabled || loadingCatalog || !products.length) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout>
    let failures = 0
    async function inspect () {
      try {
        if (document.hidden || !video || video.readyState < 2 || !video.videoWidth) return
        const side = Math.min(video.videoWidth, video.videoHeight)
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = Math.min(640, side)
        canvas.getContext('2d')!.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2,
          side, side, 0, 0, canvas.width, canvas.height)
        const blob = await encode(canvas)
        if (signal.aborted || document.hidden) return
        const data = await engine.search(blob, signal)
        if (signal.aborted || document.hidden) return
        failures = 0
        setVector(data.vector)
        setMatches(data.matches)
        setText(data.text)
        setNotice('')
        setWarning(data.failed ? 'Algunas fotos no están disponibles.' : '')
      } catch (error) {
        if (signal.aborted) return
        failures++
        setMatches([])
        setVector(undefined)
        setText('')
        setNotice(error instanceof Error && error.message.includes('Lens') ? error.message : 'Sin conexión con Lens.')
      } finally {
        if (!signal.aborted) timer = setTimeout(inspect, failures ? Math.min(10000, 2000 * failures) : 950)
      }
    }
    void inspect()
    return () => { clearTimeout(timer); controller.abort() }
  }, [engine, video, disabled, loadingCatalog, products])

  async function analyze (input: Blob | HTMLCanvasElement) {
    if (busy) return
    setBusy(true)
    setPreview('')
    setText('')
    setMatches([])
    setVector(undefined)
    setNotice('')
    setWarning('')
    setTerm(undefined)
    try {
      let canvas: HTMLCanvasElement
      if (input instanceof Blob) {
        if (input.size > 20000000) throw new Error('Elegí una foto de hasta 20 MB.')
        const bitmap = await createImageBitmap(input)
        try { canvas = frame(bitmap) } finally { bitmap.close() }
      } else canvas = input
      setPreview(canvas.toDataURL('image/jpeg', .87))
      const blob = await encode(canvas)
      try {
        const data = await engine.search(blob)
        setVector(data.vector)
        setMatches(data.matches)
        setText(data.text)
        setWarning(data.failed ? 'Algunas fotos del catálogo no están disponibles.' : '')
      } catch (error) {
        setNotice(error instanceof Error && error.message.includes('Lens') ? error.message : 'No se pudo consultar Lens. Revisá la conexión a Aegis.')
      }
    } catch (error) {
      setNotice(error instanceof Error && error.message.includes('20 MB') ? error.message : 'No pude abrir esa foto. Probá con JPG, PNG o WebP.')
    } finally { setBusy(false) }
  }

  function save (next: Reference[], message: string) {
    try {
      remember(next)
      setSaved(next)
      setNotice(message)
      setTerm(undefined)
      setPreview('')
      setMatches([])
      setVector(undefined)
      setText('')
    } catch { setNotice('El navegador no pudo guardar la referencia local.') }
  }

  function card ({ product, url, similarity, matched, code, lexical }: Hit, i: number) {
    const main = product.codes.find(c => c?.isMain)?.code || product.codes.find(c => c?.code)?.code
    const content = <>
      {url ? <img class='size-14 shrink-0 object-contain' src={url} alt='' /> : <span class='badge badge-soft'>{i + 1}</span>}
      <span><b>{product.title}</b>
          {product.subtitle && <span class='line-clamp-2 text-xs opacity-65'>{product.subtitle}</span>}
          <small>{formatCurrency(product.salePrice, product.saleCurrency)} · Stock {product.stock}{main ? ' · ' + main : ''}</small>
          <small>{[code ? 'Código' : lexical ? matched.join(' · ') : '', similarity > .39 ? 'Imagen' : ''].filter(Boolean).join(' + ')}</small></span>
    </>
    if (onSelect) return <button key={product.id} type='button' class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto' disabled={disabled} onClick={() => {
      if (disabled) return
      if (onSelect(product.id)) close()
      else setNotice('No se pudo agregar. Revisá el producto y el estado del cobro.')
    }}>{content}<strong>{label ?? 'Agregar'}</strong></button>
    if (onAdd) return <button key={product.id} type='button' class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto' disabled={!main || disabled} onClick={() => {
      if (main && !disabled) { close(); onAdd(main, product.id) }
    }}>{content}<strong>{label ?? 'Agregar'}</strong></button>
    return <a key={product.id} class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto' href={'/products/' + product.id}>{content}<strong>Ver →</strong></a>
  }

  if (video) return <div class='grid gap-2 text-sm'>
    {!disabled && <>
      {notice && <span>{notice}</span>}
      {!notice && !products.length && <span>{loadingCatalog ? 'Leyendo catálogo…' : 'Sin productos disponibles'}</span>}
      {!notice && products.length > 0 && !hits.length && <span>Buscando coincidencias…</span>}
      {warning && <span class='text-warning'>{warning}</span>}
      {!searching && hits.slice(0, 3).map(card)}
    </>}
  </div>

  return <div class='mx-auto w-full max-w-md flex flex-col gap-3'>
    <div class='flex items-center gap-3'>
      {preview && <img src={preview} class='size-20 rounded-lg object-contain bg-base-100' alt='Consulta' />}
      <button type='button' class='btn btn-soft flex-1' onClick={retry}>Otra foto</button>
    </div>
    {warning && <p class='text-warning text-sm'>{warning}</p>}
        <div role='status'>{busy || (!teaching && searching) ? 'Analizando imagen y leyendo etiqueta…' : loadingCatalog ? 'Leyendo catálogo…' : notice}</div>
        {!busy && (teaching || !searching) && !loadingCatalog && <>
          {text && hits.some(hit => hit.lexical) && <details><summary>Texto leído · {text.replace(/\s+/g, ' ').slice(0, 42)}</summary><p>{text}</p></details>}
          {!teaching && hits.length > 0 && <section class='flex flex-col gap-2'>
            <h3>{hits[0].score < .45 || (hits[1] && hits[0].score - hits[1].score < .07) ? 'Posibles coincidencias · verificá el modelo' : 'Mejor coincidencia'}</h3>
            {hits.map(card)}
          </section>}
          {preview && !hits.length && !notice && !teaching && <p>Sin coincidencias claras. Probá con el modelo visible o enseñale esta foto a Lens.</p>}
          {vector && <button type='button' class='btn btn-soft' onClick={() => setTerm(teaching ? undefined : '')}>{teaching ? 'Cancelar' : 'Enseñar esta foto a Lens'}</button>}
          {vector && teaching && <TeachProduct term={term} setTerm={setTerm} results={results} searching={searching} choose={p =>
            save([...saved.filter(r => r.id !== p.id), { id: p.id, vector }], 'Aprendido · ' + p.title + '. Probá desde otro ángulo.')
          } />}
          {saved.length > 0 && <details>
            <summary>Referencias locales ({saved.length})</summary>
            {saved.map(r => <button key={r.id} class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary disabled:opacity-50 [&_small]:block [&_small]:opacity-65 [&_strong]:ml-auto' type='button' onClick={() => save(saved.filter(s => s !== r), 'Referencia local eliminada.')}>{products.find(p => p.id === r.id)?.title}<strong>Olvidar</strong></button>)}
          </details>}
        </>}
  </div>
}

function TeachProduct ({ term, setTerm, results, searching, choose }: {
  term: string
  setTerm: (value: string) => void
  results: Item[]
  searching: boolean
  choose: (product: Item) => void
}) {
  const [limit, setLimit] = useState(10)

  return <section class='flex flex-col gap-2' aria-busy={searching}>
    <p>Elegí el producto. Se guarda una firma visual en este navegador y se reemplaza su referencia local anterior.</p>
    <input class='input w-full' type='search' aria-label='Buscar producto para Lens'
      placeholder='Busca por título, categoría, código...' value={term} onInput={e => {
        setTerm(e.currentTarget.value)
        setLimit(10)
      }} />
    {searching ? <p role='status'>Buscando…</p> : <>
      {results.slice(0, limit).map(product => {
        const code = product.codes.find(c => c?.isMain)?.code
        return <button key={product.id} type='button' class='flex items-center w-full gap-3 text-left rounded-lg p-3 bg-base-100 border border-base-content/15 hover:border-primary'
          onClick={() => choose(product)}>
          <span class='min-w-0 flex-1 wrap-anywhere'>
            <b>{product.title}</b>
            {product.subtitle && <small class='line-clamp-2'>{product.subtitle}</small>}
            <small class='block opacity-75'>{code && code + ' · '}{formatCurrency(product.salePrice, product.saleCurrency)}</small>
          </span>
          <strong>Guardar</strong>
        </button>
      })}
      {!results.length && <p role='status'>Sin resultados</p>}
      {results.length > limit && <button type='button' class='btn btn-soft' onClick={() => setLimit(limit + 10)}>Mostrar más</button>}
    </>}
  </section>
}
