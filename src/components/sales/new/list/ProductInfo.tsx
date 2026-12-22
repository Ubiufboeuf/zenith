import { SalePackages } from '@/components/packages/SalePackages'
import type { ListedItem } from '@/types/sales/listedItemTypes'

export function ProductInfo (item: ListedItem) {
  const { title, subtitle, codes } = item.product
  const mainCode = codes.find((c) => c?.isMain)?.code
  
  return (
    <div class='flex flex-col items-start'>
      <strong class='font-semibold line-clamp-2 wrap-anywhere text-base-content'>{mainCode} · {title}</strong>
      <span class='text-xs text-base-content/50 line-clamp-2 wrap-anywhere'>{subtitle}</span>
      <SalePackages {...item} />
    </div>
  )
}
