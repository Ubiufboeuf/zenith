import { useSettings } from '@/stores/settingsStore'
import { usePackages } from '@/stores/packagesStore'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { looseUnits, selectedPack } from '@/lib/products/packages'
import type { ListedItem } from '@/types/sales/listedItemTypes'

export function SalePackages ({ id, productId, quantity, pack }: ListedItem) {
  const enabled = useSettings(s => s.packages)
  const item = usePackages(s => s.items[productId])
  const selected = selectedPack(quantity, pack)
  const size = selected?.size ?? item?.size
  if (!size || (!selected && (!enabled || !item))) return null
  const count = selected?.count ?? 0
  const loose = looseUnits(quantity, count, size)

  function update (boxes: number, units: number) {
    if (!size || !Number.isSafeInteger(boxes) || boxes < 0 || !Number.isFinite(units) || units < 0) return
    const total = boxes * size + units
    if (!Number.isFinite(total)) return
    useNewSaleStore.getState().updateListedItem(id, {
      quantity: total,
      pack: boxes ? { size, count: boxes } : undefined
    })
  }

  return <details class='mt-1 text-xs w-full'>
    <summary class='cursor-pointer text-base-content'>
      {count ? `${count} cj × ${size} + ${loose} un` : `Vender por caja · ${size} un`}
    </summary>
    <div class='flex items-end flex-wrap gap-2 py-2'>
      <label>Cajas<input aria-label='Cajas vendidas' class='input input-sm block w-20 mt-1' type='number' min='0' step='1'
        value={count} onInput={event => update(event.currentTarget.valueAsNumber || 0, loose)} /></label>
      <label>Sueltas<input aria-label='Unidades sueltas vendidas' class='input input-sm block w-20 mt-1' type='number' min='0' step='any'
        value={loose} onInput={event => update(count, event.currentTarget.valueAsNumber || 0)} /></label>
      <button type='button' class='btn btn-sm' onClick={() => update(1, 0)}>Solo 1 caja</button>
    </div>
    <span>Total de la línea · {quantity} un</span>
  </details>
}
