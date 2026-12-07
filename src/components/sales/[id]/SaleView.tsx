import { useSaleStore } from '@/stores/salesStore'
import { ProductsTable } from './ProductsTable'

export function SaleView () {
  const saleDetails = useSaleStore((state) => state.saleDetails)

  return (
    <section class='h-full overflow-auto flex flex-col gap-2 flex-1 p-4'>
      <ProductsTable saleDetails={saleDetails} />
    </section>
  )
}
