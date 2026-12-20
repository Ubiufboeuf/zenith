import { formatCurrency } from '@/utils/currencies'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Lens, frame, encode, makeRanker, words, type Item, type Reference } from '@/lib/lens/engine'
import { loadCatalog, recall, remember } from '@/lib/lens/catalog'
import { observe, type Hit } from '@/lib/lens/live'
import './ProductLens.css'

type Props = {
  products: Item[]
  onAdd?: (code: string) => void
  disabled?: boolean
  close: () => void
  onSelect?: (id: string) => boolean
}

export function ProductLens ({ products, close, onAdd, disabled, onSelect }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const engine = useMemo(() => new Lens(), [])
  const rank = useMemo(() => makeRanker(products), [products])
  const [saved, setSaved] = useState(() => recall(products))
  const [refs, setRefs] = useState<Reference[]>([])
  const [loading, setLoading] = useState('Preparando catálogo…')
  const [notice, setNotice] = useState('')
  const [text, setText] = useState('')
  const [vector, setVector] = useState<Float32Array>()
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [teaching, setTeaching] = useState(false)
  const [term, setTerm] = useState('')
  const [live, setLive] = useState<Hit>()
  const [camera, setCamera] = useState(false)
  const [usePhoto, setUsePhoto] = useState(() => typeof window !== 'undefined' && (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia))
  const [cameraError, setCameraError] = useState('')
  const [warning, setWarning] = useState('')
  const all = useMemo(() => [...refs, ...saved], [refs, saved])
  const hits = useMemo(() => rank(text, vector, all), [rank, text, vector, all])

  useEffect(() => {
    dialog.current?.showModal()
    const stop = () => { if (document.hidden) setCamera(false) }
    document.addEventListener('visibilitychange', stop)
    loadCatalog(engine, products, setLoading).then(result => {
      setRefs(result.refs)
      if (result.failed) setWarning('Fallos al leer galerías o fotos: ' + result.failed)
      setLoading('')
    }).catch(() => setLoading(''))
    return () => {
      document.removeEventListener('visibilitychange', stop)
      engine.close()
    }
  }, [])

  useEffect(() => {
    if (!camera) return
    let disposed = false
    let stream: MediaStream | undefined
    async function start () {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1440 } }, audio: false })
        if (disposed) return stream.getTracks().forEach(track => track.stop())
        video.current!.srcObject = stream
        await video.current!.play()
      } catch (error) {
        if (disposed) return
        setCamera(false)
        setUsePhoto(true)
        setCameraError(error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'Revisá el permiso de cámara del navegador. También podés sacar una foto.'
          : 'No pude iniciar el video. Probá con una foto o cerrá otras aplicaciones que estén usando la cámara.')
      }
    }
    void start()
    return () => { disposed = true; stream?.getTracks().forEach(track => track.stop()) }
  }, [camera])

  useEffect(() => {
    setLive(undefined)
    if (!camera || !video.current) return
    return observe(engine, video.current, rank, all, setLive)
  }, [camera, all, rank])

  async function analyze (input: Blob | HTMLCanvasElement) {
    if (busy) return
    setCamera(false)
    setBusy(true)
    setPreview('')
    setText('')
    setVector(undefined)
    setNotice('')
    setTeaching(false)
    try {
      let canvas: HTMLCanvasElement
      if (input instanceof Blob) {
        if (input.size > 20000000) throw new Error('Elegí una foto de hasta 20 MB.')
        const bitmap = await createImageBitmap(input)
        try { canvas = frame(bitmap) } finally { bitmap.close() }
      } else canvas = input
      setPreview(canvas.toDataURL('image/jpeg', .87))
      const blob = await encode(canvas)
      const [visual, ocr] = await Promise.allSettled([engine.embed(blob), engine.read(canvas)])
      if (visual.status === 'fulfilled') setVector(visual.value)
      else setNotice(visual.reason?.message?.startsWith('Poco') ? visual.reason.message : 'Motor visual no disponible. Revisá los archivos de Lens.')
      if (ocr.status === 'fulfilled') setText(ocr.value)
      else setNotice('No se pudo leer el texto. Revisá los archivos de OCR.')
    } catch (error) {
      setNotice(error instanceof Error && error.message.includes('20 MB') ? error.message : 'No pude abrir esa foto. Probá con JPG, PNG o WebP.')
    } finally { setBusy(false) }
  }

  function save (next: Reference[], message: string) {
    try {
      remember(next)
      setSaved(next)
      setNotice(message)
      setTeaching(false)
      setTerm('')
      setPreview('')
      setVector(undefined)
      setText('')
    } catch { setNotice('El navegador no pudo guardar la referencia local.') }
  }

  function choose (file?: File) {
    if (!file) return
    if (file.type && !file.type.startsWith('image/')) return setNotice('Elegí un archivo de imagen.')
    void analyze(file)
  }

  useEffect(() => {
    function paste (event: ClipboardEvent) { choose(event.clipboardData?.files[0]) }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  }, [busy])

  const targets = teaching ? products.filter(p => {
    const terms = words(p.title + ' ' + p.brand + ' ' + p.codes.map(c => c?.code).join(' ')).join(' ')
    return words(term).every(k => terms.includes(k))
  }).slice(0, 6) : []

  function card ({ product, url, similarity, matched, code, lexical }: Hit, i: number) {
    const main = product.codes.find(c => c?.isMain)?.code || product.codes.find(c => c?.code)?.code
    const content = <>
      {url ? <img src={url} alt='' /> : <span class='zl-num'>{i + 1}</span>}
      <span><b>{product.title}</b>
          <small>{formatCurrency(product.salePrice, product.saleCurrency)} · Stock {product.stock}{main ? ' · ' + main : ''}</small>
          <small>{[code ? 'Código' : lexical ? matched.join(' · ') : '', similarity > .39 ? 'Imagen' : ''].filter(Boolean).join(' + ')}</small></span>
    </>
    if (onSelect) return <button key={product.id} type='button' class='zl-item' disabled={disabled} onClick={() => {
      if (disabled) return
      if (onSelect(product.id)) close()
      else setNotice('No se pudo agregar. Revisá el producto y el estado del cobro.')
    }}>{content}<strong>Agregar</strong></button>
    if (onAdd) return <button key={product.id} type='button' class='zl-item' disabled={!main || disabled} onClick={() => {
      if (main && !disabled) { close(); onAdd(main) }
    }}>{content}<strong>Agregar</strong></button>
    return <a key={product.id} class='zl-item' href={'/products/' + product.id}>{content}<strong>Ver →</strong></a>
  }

  return (
    <dialog ref={dialog} class='zl' onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} aria-label='Zenith Lens' onClose={close}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); choose(e.dataTransfer?.files[0]) }}>
      <header>
        <svg width='28' height='28' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'>
          <path d='M3 8V6a3 3 0 0 1 3-3h2m8 0h2a3 3 0 0 1 3 3v2M3 16v2a3 3 0 0 0 3 3h2m8 0h2a3 3 0 0 0 3-3v-2'/><circle cx='12' cy='12' r='4'/>
        </svg>
        <h2>Zenith Lens</h2><small>BETA</small>
        <button type='button' aria-label='Cerrar' onClick={close}>✕</button>
      </header>
      <div class='zl-body'>
        <div class='zl-meta'>{products.length} productos · {loading || all.length + ' referencias visuales'}</div>
        {warning && <p>{warning}</p>}
        <div class='zl-view'>
          {camera ? <video muted playsInline autoPlay ref={video} /> : preview ? <img src={preview} alt='Foto de búsqueda' /> :
            <div><b>¿Qué tenés delante?</b><p>Mostrá el producto o su etiqueta. También podés pegar una foto o arrastrarla acá.</p></div>}
        </div>
        <div class='zl-controls'>
          {camera ? <>
            <button type='button' class='zl-primary' onClick={() => { if (video.current?.videoWidth) void analyze(frame(video.current)) }}>Capturar y buscar</button>
            <button type='button' onClick={() => setCamera(false)}>Cancelar</button>
          </> : <>
            {usePhoto ? (
              <label class='zl-primary'>Sacar foto
                <input disabled={busy} type='file' accept='image/*' capture='environment' onChange={e => { choose(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
              </label>
            ) : <button type='button' class='zl-primary' disabled={busy} onClick={() => { setCamera(true); setNotice('') }}>Abrir cámara</button>}
            <label>Elegir foto<input disabled={busy} type='file' accept='image/*' onChange={e => { choose(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
          </>}
        </div>
        {usePhoto && !camera && <div class='zl-help'>
          <p>{cameraError || (window.isSecureContext ? 'Este navegador no ofrece video en vivo. Podés usar una foto.' : 'Para usar video en vivo abrí Lens por HTTPS. Acá podés buscar con una foto.')}</p>
          {!!cameraError && <button type='button' disabled={busy} onClick={() => { setCameraError(''); setUsePhoto(false); setCamera(true) }}>Reintentar video</button>}
        </div>}
        {camera && <section class='zl-live' aria-live='polite'>
          <h3>{live ? 'En vivo · verificá el producto' : 'En vivo · mantené el producto centrado'}</h3>
          {live ? card(live, 0) : <p>Mostrá la etiqueta o un objeto con foto de referencia. También podés capturar para ver más opciones.</p>}
        </section>}
        <div role='status'>{busy ? 'Analizando imagen y leyendo etiqueta…' : notice}</div>
        {!camera && !busy && <>
          {text && hits.some(hit => hit.lexical) && <details><summary>Texto leído · {text.replace(/\s+/g, ' ').slice(0, 42)}</summary><p>{text}</p></details>}
          {!teaching && hits.length > 0 && <section>
            <h3>{hits[0].score < .45 || (hits[1] && hits[0].score - hits[1].score < .07) ? 'Posibles coincidencias · verificá el modelo' : 'Mejor coincidencia'}</h3>
            {hits.map(card)}
          </section>}
          {preview && !hits.length && !loading && !teaching && <p>Sin coincidencias claras. Probá con el modelo visible o enseñale esta foto a Lens.</p>}
          {vector && <button type='button' onClick={() => setTeaching(!teaching)}>{teaching ? 'Cancelar' : 'Enseñar esta foto a Lens'}</button>}
          {vector && teaching && <section>
            <p>Elegí el producto. Se guarda una firma visual en este navegador y se reemplaza su referencia local anterior.</p>
            <input class='zl-term' placeholder='Nombre, marca o código' value={term} onInput={e => setTerm(e.currentTarget.value)} />
            {targets.map(p => <button key={p.id} type='button' class='zl-item' onClick={() => save([...saved.filter(r => r.id !== p.id), { id: p.id, vector }], 'Aprendido · ' + p.title + '. Probá desde otro ángulo.')}>{p.title}<strong>Guardar</strong></button>)}
            {!targets.length && <p>Sin resultados</p>}
          </section>}
          {saved.length > 0 && <details>
            <summary>Referencias locales ({saved.length})</summary>
            {saved.map(r => <button key={r.id} class='zl-item' type='button' onClick={() => save(saved.filter(s => s !== r), 'Referencia local eliminada.')}>{products.find(p => p.id === r.id)?.title}<strong>Olvidar</strong></button>)}
          </details>}
        </>}
        <footer>Procesamiento local · La foto de búsqueda queda en tu dispositivo.</footer>
      </div>
    </dialog>
  )
}
