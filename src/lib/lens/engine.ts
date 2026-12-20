import type { ProductWithCodes } from '@/types/products/productTypes'

export type Item = ProductWithCodes

type Reader = {
  recognize: (image: HTMLCanvasElement) => Promise<{ data: { text: string } }>
  setParameters: (params: Record<string, string>) => Promise<unknown>
  terminate: () => Promise<unknown>
}
type OCR = { createWorker: (lang: string, mode: number, config: Record<string, unknown>) => Promise<Reader> }
let library: Promise<OCR> | undefined

async function loadReader () {
  const root = location.origin + '/zenith-lens/runtime'
  if (!library) {
    library = new Promise<OCR>((resolve, reject) => {
      const tag = document.createElement('script')
      tag.src = root + '/tesseract.min.js'
      tag.onload = () => {
        const tesseract = (window as Window & { Tesseract?: OCR }).Tesseract
        if (tesseract) resolve(tesseract)
        else { library = undefined; reject(new Error('OCR no disponible')) }
      }
      tag.onerror = () => { library = undefined; reject(new Error('OCR no disponible')) }
      document.head.append(tag)
    })
  }
  const worker = await (await library).createWorker('eng', 1, {
    workerPath: root + '/worker.min.js',
    corePath: root + '/tesseract-core-simd-lstm.wasm.js',
    workerBlobURL: false, langPath: root, cacheMethod: 'none'
  })
  await worker.setParameters({ tessedit_pageseg_mode: '11' })
  return worker
}

export function frame (source: ImageBitmap | HTMLVideoElement, zoom = 1) {
  const video = source instanceof HTMLVideoElement
  const width = video ? source.videoWidth : source.width
  const height = video ? source.videoHeight : source.height
  const scale = Math.min(2, 1440 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  const w = width / zoom
  const h = height / zoom
  ctx.drawImage(source, (width-w)/2, (height-h)/2, w, h, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function encode (canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Foto inválida')), 'image/jpeg', .92))
}

export class Lens {
  private worker?: Worker
  private reader?: Promise<Reader>
  private id = 0
  private pending = new Map<number, { resolve: (v: Float32Array) => void, reject: (e: Error) => void }>()
  readonly abort = new AbortController()

  async read (canvas: HTMLCanvasElement) {
    this.abort.signal.throwIfAborted()
    this.reader ??= loadReader()
    const reader = await this.reader
    this.abort.signal.throwIfAborted()
    return (await reader.recognize(canvas)).data.text.trim().slice(0, 600)
  }

  embed (blob: Blob) {
    this.abort.signal.throwIfAborted()
    if (!this.worker) {
      this.worker = new Worker('/zenith-lens/vision.js')
      this.worker.onmessage = ({ data }) => {
        const task = this.pending.get(data.id)
        this.pending.delete(data.id)
        if (data.error) task?.reject(new Error(data.error))
        else task?.resolve(data.vector)
      }
      this.worker.onerror = () => this.endWorker()
    }
    return new Promise<Float32Array>((resolve, reject) => {
      const id = ++this.id
      this.pending.set(id, { resolve, reject })
      this.worker!.postMessage({ id, blob })
    })
  }

  private endWorker () {
    this.worker?.terminate()
    this.worker = undefined
    for (const task of this.pending.values()) task.reject(new Error('Motor visual no disponible'))
    this.pending.clear()
  }

  close () {
    this.abort.abort()
    this.endWorker()
    this.reader?.then(worker => worker.terminate()).catch(() => {})
  }
}

export type Reference = { id: string, vector: Float32Array, url?: string }

export function words (value: string) {
  return value.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)\s+(TB|GB|MB|MHZ|GHZ|HZ|W)\b/g, '$1$2')
    .replace(/\b(RTX|GTX|RX|DDR|MX|NV)\s+(?=\d)/g, '$1')
    .match(/[A-Z0-9]+/g) ?? []
}

export function makeRanker (items: Item[]) {
  const frequencies = new Map<string, number>()
  const docs = items.map(product => {
    const title = new Set(words(product.title + ' ' + product.brand))
    const terms = new Set([...title, ...words(product.subtitle)])
    for (const key of terms) frequencies.set(key, (frequencies.get(key) ?? 0) + 1)
    return { product, terms, title }
  })
  const weight = (key: string) => Math.log(1 + items.length / (frequencies.get(key) ?? 1))
  return (text: string, vector: Float32Array | undefined, refs: Reference[]) => {
    const query = new Set(words(text))
    const keys = [...query].filter(key => frequencies.has(key) && (key.length > 1 || /\d/.test(key)))
    const total = keys.reduce((s, key) => s + weight(key), 0)
    const visual = new Map<string, { similarity: number, url?: string }>()
    if (vector) for (const ref of refs) {
      const similarity = ref.vector.reduce((s, v, i) => s + v * vector[i], 0)
      if (similarity > (visual.get(ref.id)?.similarity ?? 0)) visual.set(ref.id, { similarity, url: ref.url })
    }
    return docs.map(({ product, terms, title }) => {
      const view = visual.get(product.id)
      const similarity = view?.similarity ?? 0
      const matched = keys.filter(key => terms.has(key))
      const code = product.codes.some(c => c && c.code.length >= 4 && query.has(c.code.toUpperCase()))
      const evidence = matched.reduce((s, key) => s + weight(key) * (title.has(key) ? 1 : .65), 0)
      const meaningful = matched.some(k => k.length >= 3 && !['DDR','USB','SSD','RAM','RGB','PRO'].includes(k))
      const lexical = code ? 1 : meaningful ? evidence / total * Math.min(1, evidence / 8) : 0
      const shape = Math.max(0, Math.min(1, (similarity - .32) / .62))
      const score = code ? 2 : Math.max(lexical, shape) + .33 * Math.min(lexical, shape)
      return { product, score, similarity, url: view?.url, matched, code, lexical }
    }).filter(row => row.score > .12).sort((a,b) => b.score - a.score).slice(0, 5)
  }
}
