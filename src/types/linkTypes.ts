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
  'product:scan': { data: SaleVersion & { code: string }, result: string }
  'thunder:query': { data: SaleVersion & { query: string }, result: LinkedPreview }
  'thunder:apply': { data: SaleVersion & { planId: string, ids: string[] }, result: string }
}

export type LinkRequest = {
  [K in keyof LinkActions]: { event: K, data: LinkActions[K]['data'] }
}[keyof LinkActions]

export interface LinkEvents {
  'sale:update': LinkedSale | null
  'device:connected': LinkDevice
  'device:disconnected': LinkDevice
  'status:change': LinkStatus
  'session:change': LinkSession | undefined
  'link:ping': LinkDevice
}
