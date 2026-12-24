import type { ScanMatch } from '@/lib/sales/scanMatches'
import type { Currency } from './currencyTypes'

export type LinkRole = 'host' | 'guest'

export type LinkStatus =
  | 'disconnected'
  | 'connecting'
  | 'waiting'
  | 'connected'
  | 'reconnecting'

export interface LinkDevice {
  id: string
  name: string
  role: LinkRole
  type: 'desktop' | 'laptop' | 'mobile' | 'tablet' | 'unknown'
  connected: boolean
  context?: 'hub' | LinkDestination | 'camera' | 'other'
  editor?: string
}

export interface LinkSession {
  id: string
  hostId: string
  devices: LinkDevice[]
  createdAt: number
}

export interface LinkInvitation {
  code: string
  url: string
  ttlMs: number
  expiresAt: number
}

export interface SaleVersion {
  draftId: string
  revision: number
}

export interface LinkedSale extends SaleVersion {
  undo?: boolean
  paused: boolean
  total: number
  currency: Currency
  items: {
    id: string
    title: string
    quantity: number
    discount: number
    price: number
    currency: Currency
    enabled: boolean
  }[]
}

export interface LinkedPreview extends SaleVersion {
  planId: string
  field: 'price' | 'quantity' | 'discount'
  rows: { id: string, previous: number, next?: number, error?: string }[]
}

export interface LinkActions {
  'sale:read': { data: null, result: LinkedSale }
  'catalog:scan': { data: { code: string }, result: string }
  'product:code': { data: { editor: string, code: string, target: 'MAIN' | 'BARCODE_INTERNAL' | 'BARCODE_PROVIDER' | 'QR_INTERNAL' }, result: string }
  'product:undo': { data: SaleVersion, result: string }
  'product:scan': { data: SaleVersion & { code: string, productId?: string }, result: string | { matches: ScanMatch[] } }
  'thunder:query': { data: SaleVersion & { query: string }, result: LinkedPreview }
  'thunder:apply': { data: SaleVersion & { planId: string, ids: string[] }, result: string }
}

export type LinkRequest = {
  [K in keyof LinkActions]: { event: K, data: LinkActions[K]['data'] }
}[keyof LinkActions]

export const destinations = {
  sale: { label: 'Ir a venta', path: '/sales/new' },
  product: { label: 'Crear producto', path: '/products/new' },
  sales: { label: 'Ventas', path: '/sales' },
  products: { label: 'Productos', path: '/products' }
} as const
export type LinkDestination = keyof typeof destinations

export interface LinkEvents {
  'navigation:request': { guestId: string, kind: 'sale' | 'scan' | 'edit' | 'navigate' | 'code' | 'catalog', destination?: LinkDestination, detail: string, reply: (ok: boolean) => void }
  'sale:update': LinkedSale | null
  'device:connected': LinkDevice
  'device:disconnected': LinkDevice
  'status:change': LinkStatus
  'session:change': LinkSession | undefined
  'link:ping': LinkDevice
}
