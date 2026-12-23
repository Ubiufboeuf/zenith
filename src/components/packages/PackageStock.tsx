import { useSettings } from '@/stores/settingsStore'
import { usePackages } from '@/stores/packagesStore'

export function PackageStock ({ id, stock, suffix = '' }: { id: string, stock: number, suffix?: string }) {
  const mixed = useSettings(s => s.packages && s.packageDisplay === 'mixed')
  const item = usePackages(s => s.status === 'ready' ? s.items[id] : undefined)
  if (!mixed || !item) return <>{stock}{item?.boxId === id ? '' : suffix}</>
  const box = item.boxId === id
  return <span class='whitespace-nowrap' title={box ? item.unitTitle : item.boxTitle}>
    {stock} {box ? 'cj × ' + item.size : 'un'}
  </span>
}
