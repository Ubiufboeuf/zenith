import { useCurrencySales } from '@/lib/dashboard/cards'
import { SEGMENT_COLORS } from '@/constants/ui/chartConstants'
import { TrendBadge } from '../ui/badges/TrendBadge'
import { SegmentedBarChart } from '../ui/chart/SegmentedBarChart'
import { Dot } from '../ui/Dot'
export function TodaySalesCard () {
  const { salesByCurrency, trend } = useCurrencySales()
  const fullValue = salesByCurrency.reduce((acc, v) => acc + v.percentage, 0)

  return (
    <article class='py-6 px-3 h-full grid grid-rows-[1fr_2fr_7fr]'>
      <div class='h-full px-4 flex items-center justify-between'>
        <span class='text-sm font-semibold text-base-content'>Ventas por divisa</span>
        <TrendBadge {...trend} class='border-none bg-transparent p-0' />
      </div>
      <div class='h-full flex flex-col px-4 py-3 mobile:py-4 gap-2.5'>
        <SegmentedBarChart segments={salesByCurrency} />
        <div class='h-px border-b border-base-content/20' />
      </div>
      <div class='h-full flex overflow-x-hidden overflow-y-auto scrollbar-thin scrollbar-thumb-base-content/10'>
        <ul class='list w-full h-fit min-h-full'>
          { salesByCurrency.map(({ id, label, currency, color, percentage, symbol, value }) => {
            const fraction = percentage * 100 / (fullValue || 1)
            const currencyColor = SEGMENT_COLORS[color]
            return (
              <li key={`today-sales-list-item-${id}`} class='list-row'>
                <span title={`${label} (${fraction.toFixed(2)}%)`} class='badge badge-soft'>
                  <Dot class={`size-3 ${currencyColor}`} /> <span class='text-xs'>{currency}</span>
                </span>
                <div class='flex justify-end items-center'>
                  <strong>{symbol} {value}</strong>
                </div>
              </li>
            )
          }) }
        </ul>
      </div>
    </article>
  )
}
