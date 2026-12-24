import { useKPIStore } from '@/stores/kpiStore'
import { useState } from 'preact/hooks'
import type { Period } from './kpis'
import type { TrendSentiment } from '@/types/ui/badgeTypes'

const options = [
  { id: 'seven', label: 'Últimos 7 días' },
  { id: 'week', label: 'Esta semana' },
  { id: 'thirty', label: 'Últimos 30 días' },
  { id: 'month', label: 'Este mes' }
]

export function usePeriod () {
  const [value, setValue] = useState<Period>('seven')
  const data = useKPIStore(state => state.dashboard)
  const onChange = ({ id }: { id: string }) => setValue(id as Period)
  return { data, period: value, selector: { options, value, onChange } }
}

export function useInventory () {
  const data = useKPIStore(state => state.dashboard)
  const critic = data?.critical ?? 0
  const warning = (data?.activeProducts.lowStock ?? 0) - critic
  const state = critic ? 'critic' : warning ? 'warning' : 'normal'
  return { products: data?.inventory ?? [], critic, warning, state }
}

const currencies = [
  { currency: 'UYU', label: 'Peso uruguayo', symbol: '$', color: 'primary' },
  { currency: 'USD', label: 'Dólar estadounidense', symbol: 'U$S', color: 'info' },
  { currency: 'EUR', label: 'Euro', symbol: '€', color: 'success' }
]

export function useCurrencySales () {
  const data = useKPIStore(state => state.dashboard)
  const today = data?.daily.filter(row => row.day === data.dates.at(-1)) ?? []
  const yesterday = data?.daily.filter(row => row.day === data.dates.at(-2)) ?? []
  const previous = yesterday.reduce((sum, row) => sum + row.uyu, 0)
  const current = today.reduce((sum, row) => sum + row.uyu, 0)
  const change = previous ? (current - previous) * 100 / previous : null
  const sentiment: TrendSentiment = !change ? 'neutral' : change > 0 ? 'positive' : 'negative'
  const label = change === null ? '—' : change.toFixed(1) + '%'
  const salesByCurrency = currencies.map(item => {
    const row = today.find(row => row.currency === item.currency)
    const value = data ? ((row?.amount ?? 0) / 100).toLocaleString('es-UY', { maximumFractionDigits: 2 }) : '—'
    return { ...item, id: item.currency, percentage: row?.uyu ?? 0, value }
  })
  return { salesByCurrency, trend: { sentiment, label } }
}
