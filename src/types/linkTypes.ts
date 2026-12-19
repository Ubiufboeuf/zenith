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

export interface LinkEvents {
  'thunder:query': {
    query: string
  }

  'thunder:price-update': {
    draftId: string
    revision: number
    items: {
      id: string
      price: number
    }[]
  }

  'product:scan': {
    code: string
  }

  'sale:update': {
    total: number
    currency: Currency
  }

  'device:connected': LinkDevice
  'device:disconnected': LinkDevice
  'status:change': LinkStatus
  'session:change': LinkSession | undefined
  'link:ping': LinkDevice
}
