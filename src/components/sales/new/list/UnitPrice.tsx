import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ListedItem } from '@/types/sales/listedItemTypes'
import type { TargetedInputEvent } from 'preact'
import { limit } from '@/lib/utils'
import { fromMinorUnits, toMinorUnits } from '@/utils/currencies'

export function UnitPrice ({ id, product: { salePrice }, unitPriceAtMoment }: ListedItem) {
  const updateListedItem = useNewSaleStore((state) => state.updateListedItem)
  const absolutePrice = unitPriceAtMoment ?? salePrice
  const displayPrice = fromMinorUnits(absolutePrice)

  function updateUnitPrice (event: TargetedInputEvent<HTMLInputElement>) {
    const { value } = event.currentTarget

    if (!value) {
      updateListedItem(id, { unitPriceAtMoment: 0 })
      return  
    }
    
    const parsedValue = Number(value)
    const absoluteValue = limit(0, toMinorUnits(parsedValue))

    updateListedItem(id, { unitPriceAtMoment: absoluteValue })
  }

  return (
    <label class='input input-xs w-24 text-end text-base-content'>
      $
      <input
        type='number'
        value={displayPrice}
        placeholder={String(fromMinorUnits(salePrice))}
        min='0'
        step={0.01}
        onInput={updateUnitPrice}
      />
    </label>
  )
}
