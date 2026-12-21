import { Select, type SelectOption } from '@/components/ui/Select'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ListedItem } from '@/types/sales/listedItemTypes'

const ivaOptions: SelectOption[] = [
  { id: '0', label: '0%' },
  { id: '10', label: '10%' },
  { id: '22', label: '22%' }
]

export function IvaRate ({ id, ivaRate }: ListedItem) {
  const updateListedItem = useNewSaleStore((state) => state.updateListedItem)

  function changeIvaRate (option: SelectOption) {
    updateListedItem(id, { ivaRate: Number(option.id) })
  }

  return (
    <Select
      options={ivaOptions}
      value={String(ivaRate)}
      class='select-xs w-16 text-base-content'
      onChange={changeIvaRate}
    />
  )
}
