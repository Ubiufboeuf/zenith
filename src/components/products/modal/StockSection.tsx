import { Icon } from '@/components/ui/Icon'
import { IconBoxes } from '@/components/ui/Icons'
import { RangeInputs } from './PricesSection'
import type { RangeDraft } from './PricesSection'

interface Props {
  value: RangeDraft
  onChange: (value: RangeDraft) => void
}

export function StockSection ({ value, onChange }: Props) {
  return (
    <section class='flex flex-col gap-4'>
      <span class='flex items-center justify-center gap-2 w-fit h-fit text-sm text-base-content/70 font-semibold'>
        <Icon class='size-4'>
          <IconBoxes />
        </Icon>
        Stock
      </span>

      <div class='flex flex-wrap gap-2'>
        <RangeInputs
          value={value}
          onChange={onChange}
        />
      </div>
    </section>
  )
}
