import { ProductsView } from '../products/ProductsView'

export function ProductPicker ({ add, disabled }: { add: (code: string, productId: string) => void, disabled: boolean }) {
  return <div class='link-products flex flex-col flex-1 min-h-0 min-w-0 desktop:gap-6 mobile:gap-3'>
    <ProductsView onAdd={add} disabled={disabled} />
  </div>
}
