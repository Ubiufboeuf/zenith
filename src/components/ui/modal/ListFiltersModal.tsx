import { useRef, useState } from 'preact/hooks'
import { Modal } from './Modal'
import { CloseModal } from './CloseModal'
import { Icon } from '../Icon'
import { IconFilter, IconX } from '../Icons'
import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { toMinorUnits } from '@/utils/currencies'
import type { Currency } from '@/types/currencyTypes'
import type { ListFilters, NumberRange, PriceRange, ProductFilters, SalesFilters } from '@/types/filtersTypes'
import { DOCUMENT_TYPE, DOCUMENT_TYPE_LABELS, PAYMENT_STATUS, SALE_STATUS, SALE_TYPE, SALE_TYPE_LABELS } from '@/constants/saleConstants'
import { getPaymentStatusLabel, getSaleStatusLabel } from '@/utils/labels'
import { closeModal } from '@/stores/modalStore'
import type { TargetedSubmitEvent } from 'preact'
import { ClasificationSection } from '@/components/products/modal/ClasificationSection'

const PAYMENT_METHODS = [
  'CASH',
  'DEBIT_CARD',
  'CREDIT_CARD',
  'BANK_TRANSFER'
] as const

const PAYMENT_LABELS = {
  CASH: 'Efectivo',
  DEBIT_CARD: 'Débito',
  CREDIT_CARD: 'Crédito',
  BANK_TRANSFER: 'Transferencia'
}

function readNumber (data: FormData, name: string) {
  const value = data.get(name)

  if (typeof value !== 'string' || !value.trim()) return

  const number = Number(value)

  if (!Number.isFinite(number)) {
    throw new Error('Importe inválido')
  }

  return number
}

function readRange (
  data: FormData,
  name: string,
  monetary = false
): NumberRange | undefined {
  let min = readNumber(data, `${name}-min`)
  let max = readNumber(data, `${name}-max`)

  if (min === undefined && max === undefined) return

  if (min !== undefined && max !== undefined && min > max) {
    throw new Error('El mínimo no puede superar al máximo')
  }

  if (monetary) {
    if (min !== undefined) min = toMinorUnits(min)
    if (max !== undefined) max = toMinorUnits(max)
  }

  return { min, max }
}

function readPrice (data: FormData, name: string): PriceRange | undefined {
  const range = readRange(data, name, true)

  if (!range) return

  const currency = CURRENCIES.find(
    (currency) => currency === data.get(`${name}-currency`)
  ) ?? DEFAULT_CURRENCY

  return { ...range, currency }
}

function readChoices<T extends string> (
  data: FormData,
  name: string,
  options: readonly T[]
): T[] | undefined {
  const values = data.getAll(name)
  const selected = options.filter((value) => values.includes(value))

  return selected.length === options.length
    ? undefined
    : selected
}

function readDate (data: FormData, name: string, exclusive = false) {
  const value = data.get(name)

  if (typeof value !== 'string' || !value) return

  const date = new Date(`${value}T00:00:00`)

  if (exclusive) date.setDate(date.getDate() + 1)

  return date.toISOString()
}

function readProductFilters (data: FormData): ProductFilters {
  return {
    salePrice: readPrice(data, 'salePrice'),
    costPrice: readPrice(data, 'costPrice'),
    saleCurrencies: readChoices(data, 'saleCurrencies', CURRENCIES),
    costCurrencies: readChoices(data, 'costCurrencies', CURRENCIES),
    stock: readRange(data, 'stock')
  }
}

function readSalesFilters (data: FormData): SalesFilters {
  const since = readDate(data, 'since')
  const until = readDate(data, 'until', true)

  if (since && until && since >= until) {
    throw new Error('El rango de fechas no es válido')
  }

  return {
    since,
    until,
    total: readPrice(data, 'total'),
    currencies: readChoices(data, 'currencies', CURRENCIES),
    paymentMethods: readChoices(data, 'paymentMethods', PAYMENT_METHODS),
    statuses: readChoices(data, 'statuses', Object.values(SALE_STATUS)),
    paymentStatuses: readChoices(data, 'paymentStatuses', Object.values(PAYMENT_STATUS)),
    documentTypes: readChoices(data, 'documentTypes', Object.values(DOCUMENT_TYPE)),
    saleTypes: readChoices(data, 'saleTypes', Object.values(SALE_TYPE))
  }
}

interface ChoicesProps<T extends string> {
  name: string
  label: string
  options: readonly T[]
  getLabel?: (value: T) => string | undefined
}

function Choices<T extends string> ({
  name,
  label,
  options,
  getLabel
}: ChoicesProps<T>) {
  return (
    <section class='flex flex-col gap-2'>
      <span class='text-xs font-semibold text-base-content/50'>
        {label}
      </span>

      <div class='flex flex-wrap gap-2'>
        { options.map((value) => (
          <label key={value} class='btn btn-sm not-has-checked:btn-soft'>
            <input
              hidden
              type='checkbox'
              name={name}
              value={value}
              defaultChecked
            />
            {getLabel?.(value) ?? value}
          </label>
        )) }
      </div>
    </section>
  )
}

function CurrencyChoices ({
  name,
  label
}: {
  name: string
  label: string
}) {
  return (
    <Choices<Currency>
      name={name}
      label={label}
      options={CURRENCIES}
    />
  )
}

interface RangeProps {
  name: string
  label: string
  monetary?: boolean
}

function RangeFields ({ name, label, monetary = false }: RangeProps) {
  return (
    <section class='flex flex-col gap-2'>
      <strong class='text-sm font-semibold text-base-content/70'>
        {label}
      </strong>

      <div class='flex flex-wrap gap-2'>
        { ['min', 'max'].map((bound) => (
          <label key={bound} class='flex flex-1 flex-col gap-1 min-w-24'>
            <span class='text-xs font-semibold text-base-content/50'>
              {bound === 'min' ? 'Mínimo' : 'Máximo'}
            </span>
            <input
              name={`${name}-${bound}`}
              type='number'
              step={monetary ? '0.01' : 'any'}
              min={monetary ? 0 : undefined}
              placeholder='Sin límite'
              class='input input-sm w-full'
            />
          </label>
        )) }

        { monetary && (
          <label class='flex flex-col gap-1 w-22'>
            <span class='text-xs font-semibold text-base-content/50'>
              Moneda
            </span>

            <select
              name={`${name}-currency`}
              defaultValue={DEFAULT_CURRENCY}
              class='select select-sm w-full'
            >
              { CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              )) }
            </select>
          </label>
        ) }
      </div>
    </section>
  )
}

interface Props {
  resource: 'products' | 'sales'
  onApply: (filters: ListFilters) => Promise<boolean>
  categories?: string[]
  brands?: string[]
}

export function ListFiltersModal ({ resource, onApply, categories = [], brands = [] }: Props) {
  const modalName = `filter-${resource}`
  const formRef = useRef<HTMLFormElement>(null)

  const [action, setAction] = useState<'applying' | 'clearing' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')

  const executing = useRef(false)

  async function execute (clear = false) {
    if (executing.current || !formRef.current) return

    executing.current = true
    setAction(clear ? 'clearing' : 'applying')
    setError(null)

    try {
      const data = new FormData(formRef.current)

      const filters = clear
        ? {}
        : resource === 'products'
          ? {
              ...readProductFilters(data),
              categories: category
                ? categories.filter((value) => value.toLowerCase() === category)
                : undefined,
              brands: brand
                ? brands.filter((value) => value.toLowerCase() === brand)
                : undefined
            }
          : readSalesFilters(data)

      const success = await onApply(filters)

      if (!success) {
        throw new Error('No se pudieron actualizar los resultados')
      }

      if (clear) {
        formRef.current.reset()
        setCategory('')
        setBrand('')
      }

      closeModal(modalName)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado')
    } finally {
      executing.current = false
      setAction(null)
    }
  }

  function submit (event: TargetedSubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void execute()
  }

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
