import type { Item, makeRanker } from '@/lib/lens/engine'

export type LensHit = ReturnType<ReturnType<typeof makeRanker>>[number]

export type LensOptions = {
  products?: Item[]
  label?: string
  onAdd?: (code: string, productId: string) => void
  disabled?: boolean
  onSelect?: (id: string) => boolean
}

export interface ProductLensProps extends LensOptions {
  close: () => void
  retry: () => void
  photo?: Blob | HTMLCanvasElement
  video?: HTMLVideoElement
}
