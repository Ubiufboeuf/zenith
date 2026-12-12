import { Icon } from '../ui/Icon'
import { IconFilter, IconX } from '../ui/Icons'
import { CloseModal } from '../ui/modal/CloseModal'
import { Modal } from '../ui/modal/Modal'
import { ClasificationSection } from './modal/ClasificationSection'
import { getInitialPrice, PricesSection } from './modal/PricesSection'
import type { PriceDraft, RangeDraft } from './modal/PricesSection'
import { StockSection } from './modal/StockSection'
import { ApplyFilters } from './modal/ApplyFilters'
import { ClearFilters } from './modal/ClearFilters'
import { useRef, useState } from 'preact/hooks'
import { closeModal, MODALS } from '@/stores/modalStore'
import { toMinorUnits } from '@/utils/currencies'
import { CURRENCIES } from '@/constants/currencyConstants'
import type { NumberRange, PriceRange, ProductFilters } from '@/types/filtersTypes'

export type ProcessState = 'none' | 'loading' | 'success'

export type ActiveAction =
  { type: 'none' }
| { type: 'clearing' | 'applying', state: ProcessState }

const modalName = MODALS.FILTER_PRODUCTS

interface Props {
  categories: string[]
  brands: string[]
  onApply: (filters: ProductFilters) => Promise<boolean>
}

function parseBound (value: string, monetary: boolean) {
  if (!value.trim()) return undefined

  const number = Number(value)

  if (!Number.isFinite(number)) {
    throw new Error('Valor numérico inválido')
  }

  if (!monetary) return number

  if (number < 0) {
    throw new Error('El precio no puede ser negativo')
  }

  const amount = toMinorUnits(number)

  if (!Number.isSafeInteger(amount)) {
    throw new Error('Importe fuera del rango permitido')
  }

  return amount
}

function parseRange (
  value: RangeDraft,
  monetary = false
): NumberRange | undefined {
  const min = parseBound(value.min, monetary)
  const max = parseBound(value.max, monetary)

  if (min === undefined && max === undefined) return

  if (min !== undefined && max !== undefined && min > max) {
    throw new Error('El mínimo no puede superar al máximo')
  }

  return { min, max }
}

function parsePrice (value: PriceDraft): PriceRange | undefined {
  const range = parseRange(value, true)

  if (!range) return

  return {
    ...range,
    currency: value.currency
  }
}

export function FilterProductsModal ({
  categories,
  brands,
  onApply
}: Props) {
  const [activeAction, setActiveAction] = useState<ActiveAction>({
    type: 'none'
  })

  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')

  const [sale, setSale] = useState(getInitialPrice)
  const [cost, setCost] = useState(getInitialPrice)

  const [stock, setStock] = useState<RangeDraft>({
    min: '',
    max: ''
  })

  const [error, setError] = useState<string | null>(null)
  const isExecutingRef = useRef(false)

  function getFilters (): ProductFilters {
    return {
      categories: category
        ? categories.filter((value) => value.toLowerCase() === category)
        : undefined,

      brands: brand
        ? brands.filter((value) => value.toLowerCase() === brand)
        : undefined,

      salePrice: parsePrice(sale),
      costPrice: parsePrice(cost),

      saleCurrencies: sale.currencies.length === CURRENCIES.length
        ? undefined
        : sale.currencies,

      costCurrencies: cost.currencies.length === CURRENCIES.length
        ? undefined
        : cost.currencies,

      stock: parseRange(stock)
    }
  }

  function resetFilters () {
    setCategory('')
    setBrand('')
    setSale(getInitialPrice())
    setCost(getInitialPrice())
    setStock({ min: '', max: '' })
  }

  async function execute (clear = false) {
    if (isExecutingRef.current) return

    isExecutingRef.current = true
    setError(null)

    try {
      setActiveAction({
        type: clear ? 'clearing' : 'applying',
        state: 'loading'
      })

      const filters = clear ? {} : getFilters()
      const success = await onApply(filters)

      if (!success) {
        throw new Error('No se pudieron actualizar los productos')
      }

      if (clear) resetFilters()

      closeModal(modalName)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error inesperado'
      )
    } finally {
      setActiveAction({ type: 'none' })
      isExecutingRef.current = false
    }
  }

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
