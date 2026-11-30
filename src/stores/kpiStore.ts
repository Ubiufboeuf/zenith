import type { KPIStore } from '@/types/ui/kpiTypes'
import { create } from 'zustand'

export const useKPIStore = create<KPIStore>((set) => ({
  kpis: {},
  setKPIs: (kpis) => set({ kpis })
}))
