import type { KpiItem } from '@/types/ui/kpiTypes'
import { Icon } from '../Icon'
import { TrendBadge } from '../badges/TrendBadge'

const COLORS: Record<string, string> = {
  primary: 'text-primary',
  secondary: 'text-secondary',
  accent: 'text-accent',
  info: 'text-info'
}

export function KPIMobileCard ({ title, value: content, subtext, trend, color, icon: KpiIcon, class: className = '', isLoading: isLoadingContent = false }: KpiItem & { isLoading?: boolean }) {
  const iconColor = (color ? COLORS[color] : '') || color

  return (
    <article class={`${className} not-mobile:hidden relative card h-full w-full flex flex-row flex-wrap overflow-hidden p-4 px-5 gap-4 border border-base-content/20 bg-base-100`}>
      <div class={`${isLoadingContent ? '' : 'hide'} group absolute inset-0 h-full w-full bg-base-300 transition-all duration-300 transition-discrete opacity-100 [.hide]:opacity-0`} hidden={!isLoadingContent}>
        <Icon class={`${iconColor} size-5 animate-pulse absolute left-1/2 top-1/2 -translate-1/2 group-[.hide]:left-5 group-[.hide]:top-1/2 transition-all`}>
          <KpiIcon />
        </Icon>
      </div>
      <div class='h-full w-fit flex justify-between items-center'>
        <Icon class={`${iconColor} size-5.5`}>
          <KpiIcon />
        </Icon>
      </div>
      <div class='h-full flex flex-col justify-center'>
        <span class='text-sm text-base-content/50'>{title}</span>
        <div>
          <strong class='text-lg font-bold'>{content}</strong>
          { subtext && <span class='text-sm text-base-content/50'>&nbsp;{subtext}</span> }
        </div>
      </div>
      <div class='ml-auto h-full flex items-center'>
        <TrendBadge class='badge-sm px-0 gap-1 border-0' {...{...{ label: '', sentiment: 'neutral' }, ...trend}} />
      </div>
    </article>
  )
}
