import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ListedItem } from '@/types/sales/listedItemTypes'
import type { TargetedInputEvent } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'

export function Quantity ({ id, quantity }: ListedItem) {
  const updateListedItem = useNewSaleStore((state) => state.updateListedItem)

  const [draft, setDraft] = useState(String(quantity))
  const isEditing = useRef(false)

  useEffect(() => {
    if (!isEditing.current) {
      setDraft(String(quantity))
    }
  }, [quantity])

  function handleInput (event: TargetedInputEvent<HTMLInputElement>) {
    const { value, valueAsNumber } = event.currentTarget

    setDraft(value)

    const nextQuantity = Number.isFinite(valueAsNumber)
      ? Math.max(0, valueAsNumber)
      : 0

    updateListedItem(id, { quantity: nextQuantity, pack: undefined })
  }

  return (
    <input
      type='number'
      class='input input-xs w-20'
      value={draft}
      min={0}
      step='any'
      onFocus={() => isEditing.current = true}
      onInput={handleInput}
      onBlur={() => {
        isEditing.current = false

        const current = useNewSaleStore
          .getState()
          .getListedItem(id)

        setDraft(String(current?.quantity ?? quantity))
      }}
    />
  )
}
