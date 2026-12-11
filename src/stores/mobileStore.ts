import { create } from 'zustand'

type NewSalePanel = 'products' | 'details' | 'search'

interface MobileStore {
  isMobile: boolean
  setIsMobile: (isMobile: boolean) => void

  newSalePanel: NewSalePanel
  setNewSalePanel: (newSalePanel: NewSalePanel) => void
}

export const useMobileStore = create<MobileStore>((set) => ({
  isMobile: false,
  setIsMobile: (isMobile) => set({ isMobile }),

  newSalePanel: 'products',
  setNewSalePanel: (newSalePanel) => set({ newSalePanel })
}))
