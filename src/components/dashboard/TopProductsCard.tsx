import { useState } from 'preact/hooks'
import { usePeriod } from '@/lib/dashboard/cards'
import { HorizontalBarChart } from '../ui/chart/HorizontalBarChart'
import { Select } from '../ui/Select'
import { formatCurrency } from '@/utils/currencies'

export function TopProductsCard () {
  const { data, period, selector } = usePeriod()
  const [metric, setMetric] = useState<'units' | 'revenue'>('units')
  const byUnits = metric === 'units'
  const ranking = byUnits ? data?.unitRanking : data?.ranking
  const items = (ranking ?? []).filter(row => row.period === period).map(p => {
    const units = p.units.toLocaleString('es-UY', { maximumFractionDigits: 6 }) + ' un'
    const revenue = formatCurrency(p.revenueUYU)
    return {
      id: p.id,
      label: p.title,
      value: byUnits ? p.units : p.revenueUYU,
      formattedValue: byUnits ? units : revenue,
      subText: `(${byUnits ? revenue : units})`
    }
  })

  return (
    <div class='card h-full w-full flex flex-col gap-4 p-6 border border-base-content/20 bg-base-100'>
      <div class='flex items-center justify-between gap-2 flex-wrap'>
        <Select
          ariaLabel='Orden de productos'
          class='select-sm w-64 max-w-full not-shr:select-ghost font-bold text-base-content'
          value={metric}
          options={[
            { id: 'units', label: 'Productos más vendidos' },
            { id: 'revenue', label: 'Productos con más ingresos' }
          ]}
          onChange={({ id }) => setMetric(id === 'units' ? 'units' : 'revenue')}
        />
        <Select {...selector} class='select-sm w-40 not-shr:select-ghost not-shr:text-base-content/50 transition-all' />
      </div>
      <HorizontalBarChart items={items} />
    </div>
  )
}
