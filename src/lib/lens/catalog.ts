import { API_URL } from '@/constants/envConstants'
import type { Item, Reference } from './engine'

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

