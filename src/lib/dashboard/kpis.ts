import type { Currency } from '@/types/currencyTypes'
import type { KPIData } from '@/types/ui/kpiTypes'

interface KPIsResponse {
  success: boolean
  kpis: {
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

export async function getKPIs (): Promise<Record<string, KPIData>> {
  const response = await fetch(
    `${import.meta.env.PUBLIC_API_URL}/dashboard/kpis`
  )

  if (!response.ok) {
    throw new Error('Error obteniendo los KPIs')
  }

  const data: KPIsResponse = await response.json()

  if (!data.success) {
    throw new Error('Error obteniendo los KPIs')
  }

  const {
    todaySales,
    transactions,
    activeProducts,
    clients
  } = data.kpis

  const salesChange = todaySales.previous
    ? ((todaySales.current - todaySales.previous) / todaySales.previous) * 100
    : null

  const transactionsChange = transactions.current - transactions.previous

  const salesValue = todaySales.currency === 'UYU'
    ? todaySales.current
    : todaySales.current / 100

  return {
    'today-sales': {
      value: new Intl.NumberFormat('es-UY', {
        style: 'currency',
        currency: todaySales.currency
      }).format(salesValue),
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
