import { Modal } from './Modal'
import { CloseModal } from './CloseModal'
import { Icon } from '../Icon'
import { IconFilter, IconX } from '../Icons'
import { DOCUMENT_TYPE, DOCUMENT_TYPE_LABELS, PAYMENT_STATUS, SALE_STATUS, SALE_TYPE, SALE_TYPE_LABELS } from '@/constants/saleConstants'
import { getPaymentStatusLabel, getSaleStatusLabel } from '@/utils/labels'
import { ClasificationSection } from '@/components/products/modal/ClasificationSection'
import { PAYMENT_METHODS, PAYMENT_LABELS } from '@/constants/filterConstants'
import { Choices, CurrencyChoices, RangeFields } from './filters/FilterFields'
import { useListFiltersModal, type ListFiltersModalProps } from '@/hooks/filters/useListFiltersModal'

export function ListFiltersModal (props: ListFiltersModalProps) {
  const { resource, categories = [], brands = [] } = props
  const { modalName, formRef, action, error, category, brand, setCategory, setBrand, execute, submit } = useListFiltersModal(props)

  return (
    <Modal modal={modalName}>
      <form
        ref={formRef}
        onSubmit={submit}
        class='relative h-full w-full max-h-120 max-w-160 rounded-lg bg-base-100 overflow-y-auto'
      >
        <header class='sticky top-0 flex items-center gap-2 p-4 px-6 border-b border-base-content/20 bg-base-100 z-1'>
          <Icon class='size-6'>
            <IconFilter />
          </Icon>

          <h1 class='text-lg font-semibold'>
            Filtrar {resource === 'products' ? 'productos' : 'ventas'}
          </h1>

          <CloseModal modal={modalName} class='ml-auto' shape='circle' fill='ghost'>
            <Icon class='size-6'>
              <IconX />
            </Icon>
          </CloseModal>
        </header>

        <fieldset class='flex flex-col gap-5 p-5 px-6'>
          { resource === 'products' ? (
            <>
              <ClasificationSection
                categories={categories}
                brands={brands}
                category={category}
                brand={brand}
                onCategoryChange={setCategory}
                onBrandChange={setBrand}
              />

              <hr class='text-base-content/20' />

              <RangeFields name='salePrice' label='Precio de venta' monetary />
              <CurrencyChoices name='saleCurrencies' label='Monedas originales de venta' />

              <hr class='text-base-content/20' />

              <RangeFields name='costPrice' label='Precio de compra' monetary />
              <CurrencyChoices name='costCurrencies' label='Monedas originales de compra' />

              <hr class='text-base-content/20' />

              <RangeFields name='stock' label='Stock' />
            </>
          ) : (
            <>
              <div class='flex flex-wrap gap-2'>
                { ['since', 'until'].map((name) => (
                  <label key={name} class='flex flex-1 flex-col gap-1'>
                    <span class='text-xs font-semibold text-base-content/50'>
                      {name === 'since' ? 'Desde' : 'Hasta'}
                    </span>

                    <input name={name} type='date' class='input input-sm w-full' />
                  </label>
                )) }
              </div>

              <RangeFields name='total' label='Importe total' monetary />

              <CurrencyChoices name='currencies' label='Moneda original' />

              <hr class='text-base-content/20' />

              <Choices
                name='paymentMethods'
                label='Métodos de pago'
                options={PAYMENT_METHODS}
                getLabel={(value) => PAYMENT_LABELS[value]}
              />

              <Choices
                name='statuses'
                label='Estado de venta'
                options={Object.values(SALE_STATUS)}
                getLabel={getSaleStatusLabel}
              />

              <Choices
                name='paymentStatuses'
                label='Estado de pago'
                options={Object.values(PAYMENT_STATUS)}
                getLabel={getPaymentStatusLabel}
              />

              <Choices
                name='documentTypes'
                label='Comprobante'
                options={Object.values(DOCUMENT_TYPE)}
                getLabel={(value) => DOCUMENT_TYPE_LABELS[value]}
              />

              <Choices
                name='saleTypes'
                label='Tipo de venta'
                options={Object.values(SALE_TYPE)}
                getLabel={(value) => SALE_TYPE_LABELS[value]}
              />
            </>
          ) }

          { error && <span class='text-sm text-error'>{error}</span> }
        </fieldset>

        <footer class='sticky bottom-0 flex justify-between gap-2 p-4 px-6 border-t border-base-content/20 bg-base-100 z-1'>
          <button
            type='button'
            class='btn btn-ghost'
            disabled={action !== null}
            onClick={() => void execute(true)}
          >
            {action === 'clearing' ? 'Limpiando...' : 'Limpiar'}
          </button>

          <button
            type='submit'
            class='btn btn-primary'
            disabled={action !== null}
          >
            {action === 'applying' && (
              <span class='loading loading-spinner loading-sm' />
            )}
            Aplicar filtros
          </button>
        </footer>
      </form>
    </Modal>
  )
}
