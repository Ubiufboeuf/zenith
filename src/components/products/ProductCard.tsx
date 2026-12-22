import { SalePackages } from '../packages/SalePackages'
import { LineTotal } from '../sales/new/list/LineTotal'
import { Quantity } from '../sales/new/list/Quantity'
import type { ListedItem } from '@/types/sales/listedItemTypes'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconDots } from '../ui/Icons'
import { Tooltip } from '../ui/Tooltip'

export function ProductCard (li: ListedItem) {
  const { product: { title, subtitle, codes } } = li
  const mainCode = codes.find((c) => c?.isMain)?.code
  
  return (
    <article class='card w-full h-fit p-3 gap-2 border border-base-content/20 bg-base-100'>
      <div class='w-full flex items-center justify-between'>
        <Tooltip tooltip={`${title} - ${subtitle}`} tooltip-position='bottom start'>
          <h1 class='line-clamp-2 wrap-anywhere text-base-content'>{mainCode ? `${mainCode} · ` : ''}{title}</h1>
        </Tooltip>
        <Button
          shape='square'
          size='sm'
          fill='ghost'
        >
          <Icon class='size-5 rotate-90'>
            <IconDots />
          </Icon>
        </Button>
      </div>
      <div class='flex justify-between items-center gap-2 flex-wrap *:[input]:input-sm *:[input]:w-4/10'>
        <Quantity {...li} />
        <LineTotal {...li} />
      </div>
      <SalePackages {...li} />
    </article>
  )
}
