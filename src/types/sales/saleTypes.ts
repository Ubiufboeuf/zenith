import type { DOCUMENT_TYPE, PAYMENT_STATUS, SALE_TYPE, SALE_STATUS } from '@/constants/saleConstants'
import type { Currency, DiscountType } from '../currencyTypes'
import type { ProductWithCodes } from '../products/productTypes'

export type DocumentType = typeof DOCUMENT_TYPE[keyof typeof DOCUMENT_TYPE]
export type SaleType = typeof SALE_TYPE[keyof typeof SALE_TYPE]
export type PaymentStatus = typeof PAYMENT_STATUS[keyof typeof PAYMENT_STATUS]
export type SaleStatus = typeof SALE_STATUS[keyof typeof SALE_STATUS]

export interface Sale {
  id: string
  createdAt: string
  lastModified: string
  total: number
  subtotal: number
  totalDiscount: number
  generalDiscount: number
  generalDiscountType: DiscountType
  generalDiscountAmount: number
  taxableNet: number
  exemptNet: number
  ivaAmount: number
  currency: Currency
  exchangeRate: number | null
  status: SaleStatus
  paymentStatus: PaymentStatus
  documentType: DocumentType
  saleType: SaleType
  documentSerie: string | null
  documentNumber: string | null
  clientId: string | null
  userId: string | null
}

export interface SaleDetail {
  id: string
  saleId: string
  productId: string
  quantity: number
  unitPriceAtMoment: number
  currency: Currency
  discount: number
  ivaRate: number
  snapshot: ProductWithCodes
}

export interface Payment {
  id: string
  amountPaid: number
  currency: Currency
  paymentMethod: string
  exchangeRate?: number
  createdAt?: string
}

export interface SalePayment extends Payment {
  id: string
  saleId: string
}

export interface SaleWithDetails extends Sale {
  details: SaleDetail[]
}

export interface SaleWithPayments extends Sale {
  payments: SalePayment[]
}

export interface SaleFull extends Sale {
  details: SaleDetail[]
  payments: SalePayment[]
}

export interface SalePayload {
  autoOpenBoxes?: boolean
  documentType: DocumentType
  saleType: SaleType
  currency: Currency
  exchangeRate: number
  
  userId: string | null
  cashierId: string
  clientId: string | null
  
  subtotal: number
  totalDiscount: number
  generalDiscount: number
  generalDiscountType: DiscountType
  generalDiscountAmount: number
  total: number
  taxableNet: number
  exemptNet: number
  ivaAmount: number
  
  details: (
    Omit<SaleDetail, 'id' | 'saleId' | 'snapshot'> & {
      pack?: { count: number, size: number }
      snapshot: string
      discountType: '%'
    }
  )[]
    
  payments: (Omit<Payment, 'id'> & {
    reference?: string // Para guardar el número del voucher
  })[]
  
  notes?: string
}

export type SaleProductSnapshot = ProductWithCodes
