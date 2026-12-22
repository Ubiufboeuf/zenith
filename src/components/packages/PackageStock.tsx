import { useSettings } from '@/stores/settingsStore'
import { usePackages } from '@/stores/packagesStore'
import { looseUnits } from '@/lib/products/packages'

export function PackageStock ({ id, stock, suffix = '' }: { id: string, stock: number, suffix?: string }) {
  const mixed = useSettings(s => s.packages && s.packageDisplay === 'mixed')
  const item = usePackages(s => s.status === 'ready' ? s.items[id] : undefined)
  if (!mixed || !item) return <>{stock}{suffix}</>
  const loose = looseUnits(item.stock, item.boxes, item.size)
  return <span title={`${item.stock} unidades en total · ${item.size} por caja`} class='whitespace-nowrap'>
    {item.boxes} cj · <span class={loose < 0 ? 'text-error' : ''}>{loose} un</span>
  </span>
}
