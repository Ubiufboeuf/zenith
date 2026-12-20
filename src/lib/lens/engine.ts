import { API_URL } from '@/constants/envConstants'
import type { ProductWithCodes } from '@/types/products/productTypes'

export type Item = ProductWithCodes

export function frame (source: ImageBitmap | HTMLVideoElement, zoom = 1) {
  const video = source instanceof HTMLVideoElement
  const width = video ? source.videoWidth : source.width
  const height = video ? source.videoHeight : source.height
  const scale = Math.min(1, 960 / Math.max(width, height))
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
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Foto inválida')), 'image/jpeg', .84))
}

export type Match = { id: string, imageId: string, similarity: number }

export class Lens {
  readonly abort = new AbortController()

  async search (blob: Blob, signal?: AbortSignal) {
    const response = await fetch(API_URL + '/lens/search', {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: blob,
      signal: AbortSignal.any([this.abort.signal, AbortSignal.timeout(65000), ...(signal ? [signal] : [])])
    })
    if (!response.ok) throw new Error(response.status === 429 ? 'Lens está ocupado. Intentá nuevamente.' : 'Lens no está disponible en Aegis.')
    const data: { text: string, vector: number[], matches: Match[], failed: number } = await response.json()
    if (data.vector.length !== 384) throw new Error('Respuesta de Lens inválida.')
    return { ...data, vector: Float32Array.from(data.vector) }
  }

  close () { this.abort.abort() }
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
  return (text: string, vector: Float32Array | undefined, refs: Reference[], matches: Match[] = []) => {
    const query = new Set(words(text))
    const keys = [...query].filter(key => frequencies.has(key) && (key.length > 1 || /\d/.test(key)))
    const total = keys.reduce((s, key) => s + weight(key), 0)
    const visual = new Map<string, { similarity: number, url?: string }>()
    for (const { id, imageId, similarity } of matches) {
      const url = API_URL + '/products/' + encodeURIComponent(id) + '/images/' + encodeURIComponent(imageId) + '/thumbnail'
      visual.set(id, { similarity, url })
    }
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
