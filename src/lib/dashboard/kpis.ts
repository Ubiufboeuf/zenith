import type { Currency } from '@/types/currencyTypes'
import type { KPIData } from '@/types/ui/kpiTypes'
import { formatCurrency } from '@/utils/currencies'

export type Period = 'seven' | 'week' | 'thirty' | 'month'
export type DashboardData = KPIsResponse['kpis']

interface RankedProduct {
  period: Period
  id: string
  title: string
  units: number
  revenueUYU: number
}

interface KPIsResponse {
  success: boolean
  kpis: {
    dates: string[]
    periods: Record<Period, number>
    daily: { day: string, currency: Currency, amount: number, uyu: number, operations: number }[]
    inventory: { id: string, title: string, category: string, stock: number }[]
    critical: number
    ranking: RankedProduct[]
    unitRanking: RankedProduct[]
    todaySales: {
      current: number
      previous: number
      currency: Currency
    }
    transactions: {
      current: number
      previous: number
    }
    activeProducts: {
      current: number
      total: number
      lowStock: number
    }
    clients: {
      total: number
      newThisWeek: number
    }
  }
}

export async function getKPIs (signal?: AbortSignal): Promise<DashboardData> {
  const response = await fetch(
    `${import.meta.env.PUBLIC_API_URL}/dashboard/kpis`, { signal }
  )

  if (!response.ok) {
    throw new Error('Error obteniendo los KPIs')
  }

  const data: KPIsResponse = await response.json()

  if (!data.success || !data.kpis?.dates?.length) {
    throw new Error('Error obteniendo los KPIs')
  }

  return data.kpis
}

export function formatKPIs (data: DashboardData): Record<string, KPIData> {
  const {
    todaySales,
    transactions,
    activeProducts,
    clients
  } = data

  const salesChange = todaySales.previous
    ? ((todaySales.current - todaySales.previous) / todaySales.previous) * 100
    : null

  const transactionsChange = transactions.current - transactions.previous

  return {
    'today-sales': {
      value: formatCurrency(todaySales.current, todaySales.currency),
      trend: {
        label: salesChange === null
          ? 'Sin comparación'
          : `${salesChange > 0 ? '+' : ''}${salesChange.toFixed(1)}%`,
        sentiment: salesChange === null || salesChange === 0
          ? 'neutral'
          : salesChange > 0 ? 'positive' : 'negative'
      }
    },

    'transactions': {
      value: String(transactions.current),
      trend: {
        label: transactionsChange === 0
          ? 'Sin cambios'
          : `${Math.abs(transactionsChange)} ${transactionsChange > 0 ? 'más' : 'menos'} que ayer`,
        sentiment: transactionsChange === 0
          ? 'neutral'
          : transactionsChange > 0 ? 'positive' : 'negative'
      }
    },

    'active-products': {
      value: String(activeProducts.current),
      subtext: `/ ${activeProducts.total}`,
      trend: {
        label: activeProducts.lowStock > 0
          ? `${activeProducts.lowStock} bajo stock`
          : 'Stock suficiente',
        sentiment: activeProducts.lowStock > 0
          ? 'warning'
          : 'positive'
      }
    },

    'clients': {
      value: String(clients.total),
      trend: {
        label: `+${clients.newThisWeek} esta semana`,
        sentiment: clients.newThisWeek > 0
          ? 'positive'
          : 'neutral'
      }
    }
  }
}
