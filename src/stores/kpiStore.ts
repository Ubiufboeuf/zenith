import type { DashboardData } from '@/lib/dashboard/kpis'
import type { KPIStore } from '@/types/ui/kpiTypes'
import { create } from 'zustand'

export const useKPIStore = create<KPIStore & { dashboard?: DashboardData }>((set) => ({
  kpis: {},
  setKPIs: (kpis) => set({ kpis })
}))
