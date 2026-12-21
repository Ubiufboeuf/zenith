import { useNewSaleStore } from '@/stores/newSaleStore'
import type { TargetedInputEvent } from 'preact'
import type { ListedItem } from '@/types/sales/listedItemTypes'

export function Discount ({ id, discount }: ListedItem) {
  const updateListedItem = useNewSaleStore((state) => state.updateListedItem)

  function updateDiscount (event: TargetedInputEvent<HTMLInputElement>) {
    const { valueAsNumber } = event.currentTarget

    const discount = Number.isFinite(valueAsNumber)
      ? Math.max(0, Math.min(valueAsNumber, 100))
      : 0

    updateListedItem(id, { discount })
  }

  return (
    <input
      type='number'
      class='input input-xs w-20 text-base-content'
      min='0'
      max='100'
      step='1'
      placeholder='0%'
      value={discount || ''}
      onInput={updateDiscount}
    />
  )
}
