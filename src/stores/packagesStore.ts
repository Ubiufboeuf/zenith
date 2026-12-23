import { create } from 'zustand'
import { useEffect } from 'preact/hooks'
import { API_URL } from '@/constants/envConstants'
import { sync } from '@/lib/sync'
import { useSettings } from './settingsStore'

export interface Presentation {
  boxId: string
  boxTitle: string
  unitTitle: string
  productId: string
  size: number
  boxes: number
  policy: 'inherit' | 'auto' | 'manual'
  revision: number
  stock: number
}

export interface Movement {
  id: number
  kind: 'migration' | 'configure' | 'open' | 'sale'
  createdAt: string
  opened: number
  sold: number
  afterBoxes: number
  size: number
  stock: number
}

interface State {
  items: Record<string, Presentation>
  status: 'loading' | 'ready' | 'error'
}

export const usePackages = create<State>(() => ({ items: {}, status: 'loading' }))
const url = API_URL + '/products/packages'
let generation = 0

export async function refreshPackages () {
  const current = ++generation
  try {
    const response = await fetch(url, { cache: 'no-store' })
    const data = await response.json()
    if (!response.ok || !Array.isArray(data.packages)) throw new Error()
    const items = Object.fromEntries(data.packages.map((item: Presentation) => [item.productId, item]))
    for (const item of data.packages) items[item.boxId] = item
    if (current === generation) usePackages.setState({ items, status: 'ready' })
  } catch {
    if (current === generation) usePackages.setState({ status: 'error' })
  }
}

export function usePackageFeed () {
  const enabled = useSettings(s => s.packages)
  useEffect(() => {
    if (!enabled) return
    void refreshPackages()
    const unsubscribe = sync.subscribeChanges(resource => {
      if (resource === 'products') void refreshPackages()
    })
    window.addEventListener('focus', refreshPackages)
    return () => {
      unsubscribe()
      window.removeEventListener('focus', refreshPackages)
    }
  }, [enabled])
  return enabled
}

export async function getHistory (id: string, signal: AbortSignal): Promise<Movement[]> {
  const response = await fetch(url + '/' + encodeURIComponent(id) + '/history', { signal })
  if (!response.ok) throw new Error()
  return (await response.json()).movements
}

export async function changePresentation (id: string, revision: number, change: object) {
  const response = await fetch(url + '/' + encodeURIComponent(id), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...change, revision })
  })
  const result = await response.json()
  if (!response.ok || !result.success) throw new Error(result.message || 'No se pudo confirmar el cambio.')
}
