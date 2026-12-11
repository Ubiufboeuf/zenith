import { v4 } from 'uuid'
import type { ListedItem } from '@/components/sales/new/ListView'
import { DEFAULT_CURRENCY, DEFAULT_DISCOUNT_TYPE } from '@/constants/currencyConstants'
import { DOCUMENT_TYPE, SALE_TYPE } from '@/constants/saleConstants'
import type { Currency, DiscountType } from '@/types/currencyTypes'
import type { ProductWithCodes } from '@/types/products/productTypes'
import type { DocumentType, Payment, SaleType } from '@/types/sales/saleTypes'
import { create } from 'zustand'

interface NewSaleStore {
  draftId: string | null
  setDraftId: (draftId: string | null) => void
  ensureDraftId: () => string
 
  products: ProductWithCodes[]
  getProduct: (productId: string) => ProductWithCodes | undefined
  setProducts: (products: ProductWithCodes[]) => void

  listedItems: ListedItem[]
  getListedItem: (listedItemId: string) => ListedItem | undefined
  setListedItems: (listedItems: ListedItem[]) => void
  updateListedItem: (listedItemId: string, data: Partial<ListedItem>) => void
  deleteListedItem: (listedItemId: string) => void

  isCheckoutModalOpen: boolean
  openCheckoutModal: () => void
  closeCheckoutModal: () => void

  total: string | number
  setTotal: (total: string | number) => void

  payments: Payment[]
  setPayments: (payments: Payment[]) => void
  addPayment: (payment: Payment) => void
  deletePayment: (id: string) => void
  updatePayment: (paymentId: string, data: Partial<Payment>) => void

  rest: number
  setRest: (rest: number) => void

  documentType?: DocumentType
  setDocumentType: (documentType?: DocumentType) => void
  saleType?: SaleType
  setSaleType: (saleType?: SaleType) => void
  currency?: Currency
  setCurrency: (currency?: Currency) => void
  subtotal?: string | number
  setSubtotal: (subtotal?: string | number) => void
  totalDiscount?: number
  setTotalDiscount: (totalDiscount?: number) => void
  generalDiscount?: number
  setGeneralDiscount: (generalDiscount?: number) => void
  generalDiscountType: DiscountType
  setGeneralDiscountType: (generalDiscountType: DiscountType) => void
  generalDiscountAmount?: number
  setGeneralDiscountAmount: (generalDiscountAmount?: number) => void
  taxableNet: number
  setTaxableNet: (taxableNet: number) => void
  exemptNet: number
  setExemptNet: (exemptNet: number) => void
  ivaAmount: number
  setIvaAmount: (ivaAmount: number) => void
}

export const useNewSaleStore = create<NewSaleStore>((set, get) => ({
  draftId: null,

  setDraftId: (draftId) => set({ draftId }),

  ensureDraftId: () => {
    const existing = get().draftId

    if (existing) return existing

    const draftId = v4()

    set({ draftId })

    return draftId
  },
  
  products: [],
  getProduct: (id) => get().products.find((p) => p.id === id),
  setProducts: (products) => set({ products }),

  listedItems: [],
  getListedItem: (id) => get().listedItems.find((li) => li.id === id),
  setListedItems: (listedItems) => set({ listedItems }),
  updateListedItem: (id, data) => set(({ listedItems }) => {
    const idx = listedItems.findIndex((li) => li.id === id)

    if (idx === -1) return {}

    const newListedItems = [...listedItems]

    newListedItems[idx] = {
      ...listedItems[idx],
      ...data
    }

    return {
      listedItems: newListedItems
    }
  }),
  deleteListedItem: (id) => set(({ listedItems }) => ({ listedItems: listedItems.filter((li) => li.id !== id) })),

  isCheckoutModalOpen: false,
  openCheckoutModal: () => set({ isCheckoutModalOpen: true }),
  closeCheckoutModal: () => set({ isCheckoutModalOpen: false }),

  total: 0,
  setTotal: (total) => set({ total }),

  payments: [{ id: 'initial', paymentMethod: 'CASH', amountPaid: 0, currency: DEFAULT_CURRENCY }],
  setPayments: (payments) => set({ payments }),
  addPayment: (payment) => set(({ payments }) => ({ payments: [...payments, payment] })),
  deletePayment: (id) => set(({ payments }) => ({ payments: payments.filter((p) => p.id !== id) })),
  updatePayment: (id, data) => set(({ payments }) => {
    const idx = payments.findIndex((p) => p.id === id)
    if (idx === -1) return {}

    const newPayments = [...payments]
    newPayments[idx] = {...payments[idx], ...data}

    return {
      payments: newPayments
    }
  }),

  rest: 0,
  setRest: (rest) => set({ rest }),

  documentType: DOCUMENT_TYPE.RECEIPT,
  setDocumentType: (documentType) => set({ documentType }),
  saleType: SALE_TYPE.IMMEDIATE,
  setSaleType: (saleType) => set({ saleType }),
  currency: DEFAULT_CURRENCY,
  setCurrency: (currency) => set({ currency }),
  subtotal: '0',
  setSubtotal: (subtotal) => set({ subtotal }),
  totalDiscount: undefined,
  setTotalDiscount: (totalDiscount) => set({ totalDiscount }),
  generalDiscount: undefined,
  setGeneralDiscount: (generalDiscount) => set({ generalDiscount }),
  generalDiscountType: DEFAULT_DISCOUNT_TYPE,
  setGeneralDiscountType: (generalDiscountType) => set({ generalDiscountType }),
  generalDiscountAmount: undefined,
  setGeneralDiscountAmount: (generalDiscountAmount) => set({ generalDiscountAmount }),
  taxableNet: 0,
  setTaxableNet: (taxableNet) => set({ taxableNet }),
  exemptNet: 0,
  setExemptNet: (exemptNet) => set({ exemptNet }),
  ivaAmount: 0,
  setIvaAmount: (ivaAmount) => set({ ivaAmount })
}))
