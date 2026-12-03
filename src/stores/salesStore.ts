import type { SaleDetail, SaleFull } from '@/types/sales/saleTypes'
import { create } from 'zustand'

interface SaleStore {
  sale: SaleFull | null
  setSale: (sale: SaleFull | null) => void
  
  saleDetails: SaleDetail[]
  setSaleDetails: (saleDetails: SaleDetail[]) => void
}

export const useSaleStore = create<SaleStore>((set) => ({
  sale: null,
  setSale: (sale) => set({ sale }),
  
  saleDetails: [],
  setSaleDetails: (saleDetails) => set({ saleDetails })
}))
