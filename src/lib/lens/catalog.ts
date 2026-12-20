import { API_URL } from '@/constants/envConstants'
import { getProductImages } from '@/lib/api'
import type { Item, Lens, Reference } from './engine'

const signatures = new Map<string, Float32Array>()
const key = () => 'zenith-lens-v1:' + API_URL

export function recall (items: Item[]): Reference[] {
  try {
    const saved: Record<string, number[]> = JSON.parse(localStorage.getItem(key()) || '{}')
    return items.flatMap(({ id }) => Array.isArray(saved[id]) && saved[id].length === 384
      ? [{ id, vector: Float32Array.from(saved[id]) }] : [])
  } catch { return [] }
}

export function remember (refs: Reference[]) {
  const data = Object.fromEntries(refs.map(({ id, vector }) => [id, Array.from(vector, n => +n.toFixed(6))]))
  localStorage.setItem(key(), JSON.stringify(data))
}

export async function loadCatalog (engine: Lens, items: Item[], update: (note: string) => void) {
  const refs: Reference[] = []
  const { signal } = engine.abort
  const products = items.filter(p => p.coverImageId)
  let failed = 0
  for (const [i, product] of products.entries()) {
    signal.throwIfAborted()
    update('Preparando fotos · ' + (i + 1) + ' de ' + products.length)
    const ids = new Set([product.coverImageId!])
    try {
      for (const image of await getProductImages(product.id, AbortSignal.any([signal, AbortSignal.timeout(8000)]))) ids.add(image.id)
    } catch { failed++ }
    for (const id of ids) {
      signal.throwIfAborted()
      const url = API_URL + '/products/' + encodeURIComponent(product.id) + '/images/' + encodeURIComponent(id)
      try {
        let vector = signatures.get(url)
        if (!vector) {
          const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) })
          if (!response.ok) throw new Error('Imagen no disponible')
          vector = await engine.embed(await response.blob())
          if (signatures.size >= 600) signatures.clear()
          signatures.set(url, vector)
        }
        refs.push({ id: product.id, vector, url: url + '/thumbnail' })
      } catch { failed++ }
    }
  }
  signal.throwIfAborted()
  return { refs, failed }
}
