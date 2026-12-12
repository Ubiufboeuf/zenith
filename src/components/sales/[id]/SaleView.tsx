import { useSaleStore } from '@/stores/salesStore'
import { ProductsTable } from './ProductsTable'
import { MobileProductsList } from './MobileProductsList'

export function SaleView () {
  const saleDetails = useSaleStore((state) => state.saleDetails)
  const sale = useSaleStore((state) => state.sale)

  return (
    <section class='h-full min-w-0 overflow-auto flex flex-col gap-2 flex-1 p-4 mobile:h-auto mobile:flex-none mobile:overflow-visible mobile:p-2'>
      <div class='contents mobile:hidden'>
        <ProductsTable saleDetails={saleDetails} />
      </div>

      <div class='hidden mobile:block'>
        <MobileProductsList
          saleDetails={saleDetails}
          loading={!sale}
        />
      </div>
    </section>
  )
}
