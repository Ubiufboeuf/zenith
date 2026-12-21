import { Table } from '@/components/ui/table/Table'
import type { TableColumn } from '@/types/ui/tableTypes'
import type { ListedItem } from '@/types/sales/listedItemTypes'
import { UnitPrice } from './UnitPrice'
import { IvaRate } from './IvaRate'
import { Discount } from './Discount'
import { LineTotal } from './LineTotal'
import { ToggleItem } from './ToggleItem'
import { Quantity } from './Quantity'
import { ProductInfo } from './ProductInfo'
import { DeleteProduct } from './DeleteProduct'

const columns: TableColumn<ListedItem>[] = [
  { key: 'delete', header: '', width: '64px', align: 'center', class: 'p-0!', render: (item) => <DeleteProduct {...item} /> },
  { key: 'product', header: 'Producto', width: 'minmax(240px, 1fr)', class: 'pl-0!', headerClass: 'pl-0!', render: (item) => <ProductInfo {...item} /> },
  { key: 'count', header: 'Cantidad', width: '96px', render: (item) => <Quantity {...item} /> },
  { key: 'salePrice', header: 'Precio unitario', width: 'max-content', render: (item) => <UnitPrice {...item} /> },
  { key: 'iva', header: 'IVA', width: 'min-content', render: (item) => <IvaRate {...item} /> },
  { key: 'discount', header: 'Descuento', width: '96px', render: (item) => <Discount {...item} /> },
  { key: 'price', header: 'Importe', width: 'minmax(auto,200px)', render: (item) => <LineTotal {...item} /> },
  { key: 'checkbox', header: '', width: '64px', align: 'center', class: 'p-0!', render: (item) => <ToggleItem {...item} /> }
]

export function SaleLines ({ listedItems, hidden }: { listedItems: ListedItem[], hidden: boolean }) {
  return (
    <div class='relative h-full' hidden={hidden}>
      { !listedItems.length && <div class='absolute z-4 left-1/2 top-1/2 -translate-1/2 flex flex-col gap-2 text-center text-base-content/60 font-semibold'>
        <span>Nada cargado todavía.</span>
        <span>Pulsa <kbd class='kbd'>F2</kbd> para buscar un artículo.</span>
      </div> }
      <Table
        id='loaded-products-in-new-sale'
        data={listedItems}
        columns={columns}
        class='h-full w-full text-sm rounded-lg *:rounded-lg [&_.cell]:p-2 overflow-hidden border border-base-content/20 bg-base-100 [&_.group:hover_.body-row]:bg-base-200 [&_.body-row]:transition-colors'
        stickyHeader
      />
    </div>
  )
}
