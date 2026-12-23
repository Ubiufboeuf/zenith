import { useSettings } from '@/stores/settingsStore'
import { usePackages } from '@/stores/packagesStore'
import type { ListedItem } from '@/types/sales/listedItemTypes'

export function SalePackages ({ productId, quantity, pack }: ListedItem) {
  const enabled = useSettings(s => s.packages)
  const item = usePackages(s => s.items[productId])
  if (pack) return <small>Borrador anterior · {quantity} unidades al precio unitario</small>
  if (!enabled || !item) return null
  return <span class='text-xs mt-1 opacity-75'>
    {item.boxId === productId ? `${quantity} cajas × ${item.size} un · ${quantity * item.size} un` : 'Venta por unidad'}
  </span>
}
