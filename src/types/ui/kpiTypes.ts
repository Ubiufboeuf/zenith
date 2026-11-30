import type { ReactNode } from 'preact/compat'
import type { TrendBadgeProps } from './badgeTypes'

export type KPIData = {
  value: string
  subtext?: string
  trend?: TrendBadgeProps
}

export interface KpiItem extends KPIData {
  id: string
  title: string
  color?: string
  icon: () => ReactNode
  class?: string
}

export type KPIDefinition = Pick<
  KpiItem,
  'id' | 'title' | 'color' | 'icon'
>

export type KPIStore = {
  kpis: Partial<Record<string, KPIData>>
  setKPIs: (kpis: Record<string, KPIData>) => void
}
