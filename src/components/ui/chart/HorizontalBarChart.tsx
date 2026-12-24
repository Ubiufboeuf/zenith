import type { HorizontalBarChartProps } from '@/types/ui/chartTypes'
import { useId } from 'preact/hooks'
import { Progress } from '../Progress'

export function HorizontalBarChart ({ items, class: className = '' }: HorizontalBarChartProps) {
  const chartId = useId()
  const maxValue = Math.max(0, ...items.map(({ value }) => value)) || 1
  
  return (
    <article class={`${className} h-full w-full flex flex-col gap-3`}>
      { items.map(({ id, label, value, formattedValue, subText }) => {
        const val = formattedValue ?? value
        const progress = value / maxValue * 100
        
        return (
          <div key={`hb_chart-${chartId}-item-${id}`} class='h-fit w-full'>
            <div class='h-fit w-full flex justify-between pb-0.5'>
              <a href={`/products/${id}`} title={label} class='link link-hover text-sm line-clamp-1 h-fit'>{label}</a>
              <div class='min-w-fit'>
                <span class='text-sm font-semibold'>{val}</span>
                <span class='text-sm font-semibold text-base-content/50'>{val ? ` ${subText}` : subText}</span>
              </div>
            </div>
            <Progress class='h-2 w-full rounded-full text-primary bg-primary/20' progress={`${progress}%`} />
          </div>
        )
      }) }
    </article>
  )
}
