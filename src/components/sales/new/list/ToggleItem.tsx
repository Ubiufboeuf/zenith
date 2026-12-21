import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ListedItem } from '@/types/sales/listedItemTypes'

export function ToggleItem ({ id }: ListedItem) {
  const enabled = useNewSaleStore((state) => state.getListedItem(id)?.enabled ?? false)
  const updateListedItem = useNewSaleStore((state) => state.updateListedItem)

  return (
    <div class='w-full aspect-square p-2'>
      <label class='flex items-center justify-center h-full w-full'>
        <input
          type='checkbox'
          checked={enabled}
          onChange={(event) => {
            updateListedItem(id, {
              enabled: event.currentTarget.checked
            })
          }}
          class='checkbox checkbox-accent'
        />
      </label>
    </div>
  )
}
