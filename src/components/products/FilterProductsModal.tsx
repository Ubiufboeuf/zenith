import { Icon } from '../ui/Icon'
import { IconFilter, IconX } from '../ui/Icons'
import { CloseModal } from '../ui/modal/CloseModal'
import { Modal } from '../ui/modal/Modal'
import { ClasificationSection } from './modal/ClasificationSection'
import { PricesSection } from './modal/PricesSection'
import { StockSection } from './modal/StockSection'
import { ApplyFilters } from './modal/ApplyFilters'
import { ClearFilters } from './modal/ClearFilters'

import { useProductFilters, type ProductFiltersProps } from '@/hooks/filters/useProductFilters'
export type { ActiveAction, ProcessState } from '@/types/filterActionTypes'

export function FilterProductsModal (props: ProductFiltersProps) {
  const { categories, brands } = props
  const { modalName, activeAction, category, setCategory, brand, setBrand, sale, setSale, cost, setCost, stock, setStock, error, execute } = useProductFilters(props)

  return (
    <Modal modal={modalName}>
      <div class='relative h-full w-full max-h-120 max-w-160 rounded-lg bg-base-100 overflow-y-auto'>
        <div class='relative h-full w-full min-h-fit flex flex-col'>
          <header class='sticky top-0 w-full h-fit flex items-center gap-2 p-4 px-6 border-b border-base-content/20 bg-base-100 z-1'>
            <Icon class='size-6'>
              <IconFilter />
            </Icon>

            <h1 class='flex items-center justify-center text-lg font-semibold'>
              Filtrar productos
            </h1>

            <CloseModal
              modal={modalName}
              class='ml-auto'
              shape='circle'
              fill='ghost'
            >
              <Icon class='size-6'>
                <IconX />
              </Icon>
            </CloseModal>
          </header>

          <main class='w-full flex-1 flex'>
            <div class='h-fit w-full flex flex-col gap-6 p-5 px-6'>
              <ClasificationSection
                categories={categories}
                brands={brands}
                category={category}
                brand={brand}
                onCategoryChange={setCategory}
                onBrandChange={setBrand}
              />

              <hr class='text-base-content/20' />

              <PricesSection
                sale={sale}
                cost={cost}
                onSaleChange={setSale}
                onCostChange={setCost}
              />

              <hr class='text-base-content/20' />

              <StockSection
                value={stock}
                onChange={setStock}
              />

              { error && (
                <span role='alert' class='text-sm font-semibold text-error'>
                  {error}
                </span>
              ) }
            </div>
          </main>

          <footer class='sticky bottom-0 h-fit w-full flex justify-between gap-2 p-4 px-6 border-t border-base-content/20 bg-base-100 z-1'>
            <ClearFilters
              activeAction={activeAction}
              clearer={() => void execute(true)}
            />

            <ApplyFilters
              activeAction={activeAction}
              applier={() => void execute()}
            />
          </footer>
        </div>
      </div>
    </Modal>
  )
}
