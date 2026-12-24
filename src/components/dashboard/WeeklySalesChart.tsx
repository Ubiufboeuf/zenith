import { usePeriod } from '@/lib/dashboard/cards'
import { formatCurrency } from '@/utils/currencies'
import { LineChart } from '../ui/chart/LineChart'
import { Select } from '../ui/Select'

const chartSize = [632, 208]
const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const rows = ['', '', '', '']

export function WeeklySalesChart () {
  const { data, period, selector } = usePeriod()
  const days = data?.dates.slice(-data.periods[period]) ?? []
  const values = days.map(day => data?.daily.reduce((sum, row) => row.day === day ? sum + row.uyu : sum, 0) ?? 0)
  const max = Math.max(1, ...values)
  const columns = days.map((day, i) => {
    if (days.length <= 7) return weekdays[new Date(day).getUTCDay()]
    const step = Math.ceil(days.length / 7)
    return i === days.length - 1 || (i % step === 0 && days.length - i > step)
      ? day.slice(8) + '/' + day.slice(5, 7) : ''
  })
  const points = values.map((value, i) => [
    days.length === 1 ? chartSize[0] / 2 : chartSize[0] * i / (days.length - 1),
    chartSize[1] * (1 - value / max)
  ])
  const titles = days.map((day, i) => day + ' · ' + formatCurrency(values[i], 'UYU'))

  return (
    <article class='p-4 h-full flex flex-col'>
      <div class='flex items-center justify-between'>
        <span class='px-2 text-md font-bold text-base-content'>{period === 'month' || period === 'thirty' ? 'Ventas del mes' : 'Ventas de la semana'}</span>
        <Select class='w-48 not-shr:select-ghost not-shr:text-base-content/50 transition-all' {...selector} />
      </div>
      <LineChart
        size={chartSize}
        columns={columns}
        rows={rows}
        points={points}
        titles={titles}
        pointSize='4'
        pointStrokeWidth='2'
      />
    </article>
  )
}
