import { useEffect, useMemo, useState } from 'preact/hooks'
import { Lens, frame, encode, makeRanker, type Item, type Match, type Reference } from '@/lib/lens/engine'
import { recall, remember } from '@/lib/lens/catalog'
import { useCatalogSearch } from '@/hooks/useCatalogSearch'
import { getProducts } from '@/lib/api'
import type { LensHit, ProductLensProps } from '@/types/lensTypes'
import { captureSquareFrame } from '@/lib/scanner/frame'

export function useProductLens ({ products: provided, close, onAdd, disabled, onSelect, photo, video }: ProductLensProps) {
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
  const hits = useMemo<LensHit[]>(() => {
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
        const blob = await encode(captureSquareFrame(video, 640))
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


  function select (product: Item) {
    if (disabled) return
    if (onSelect) {
      if (onSelect(product.id)) close()
      else setNotice('No se pudo agregar. Revisá el producto y el estado del cobro.')
    } else if (onAdd) {
      const main = product.codes.find(c => c?.isMain)?.code || product.codes.find(c => c?.code)?.code
      if (main) {
        close()
        onAdd(main, product.id)
      }
    }
  }

  function teach (product: Item) {
    if (!vector) return
    save([...saved.filter(r => r.id !== product.id), { id: product.id, vector }], 'Aprendido · ' + product.title + '. Probá desde otro ángulo.')
  }

  function forget (reference: Reference) {
    save(saved.filter(item => item !== reference), 'Referencia local eliminada.')
  }

  return {
    products, loadingCatalog, hits, notice, warning, text, preview, busy, teaching, term, setTerm,
    results, searching, saved, hasVector: !!vector, teach, forget, select,
    toggleTeaching: () => setTerm(teaching ? undefined : '')
  }
}

export type ProductLensController = ReturnType<typeof useProductLens>
