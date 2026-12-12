import { Icon } from '@/components/ui/Icon'
import { IconDollar } from '@/components/ui/Icons'
import { NumberInput } from '@/components/ui/input/NumberInput'
import { Select } from '@/components/ui/Select'
import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import type { Currency } from '@/types/currencyTypes'

export interface RangeDraft {
  min: string
  max: string
}

export interface PriceDraft extends RangeDraft {
  currency: Currency
  currencies: Currency[]
}

export function getInitialPrice (): PriceDraft {
  return {
    min: '',
    max: '',
    currency: DEFAULT_CURRENCY,
    currencies: [...CURRENCIES]
  }
}

interface RangeInputsProps {
  value: RangeDraft
  onChange: (value: RangeDraft) => void
  monetary?: boolean
}

export function RangeInputs ({ value, onChange, monetary = false }: RangeInputsProps) {
  return (
    <>
      <NumberInput
        class='flex flex-1 flex-col gap-1 w-46 text-base-content/50 *:text-xs'
        label='Mínimo'
        placeholder='Sin límite'
        value={value.min}
        step={monetary ? '0.01' : 'any'}
        min={monetary ? 0 : undefined}
        size='sm'
        onInput={({ currentTarget }) => {
          onChange({ ...value, min: currentTarget.value })
        }}
      />

      <NumberInput
        class='flex flex-1 flex-col gap-1 w-46 text-base-content/50 *:text-xs'
        label='Máximo'
        placeholder='Sin límite'
        value={value.max}
        step={monetary ? '0.01' : 'any'}
        min={monetary ? 0 : undefined}
        size='sm'
        onInput={({ currentTarget }) => {
          onChange({ ...value, max: currentTarget.value })
        }}
      />
    </>
  )
}

interface PriceFieldsProps {
  label: string
  value: PriceDraft
  onChange: (value: PriceDraft) => void
}

function PriceFields ({ label, value, onChange }: PriceFieldsProps) {
  function toggleCurrency (currency: Currency) {
    const currencies = value.currencies.includes(currency)
      ? value.currencies.filter((c) => c !== currency)
      : [...value.currencies, currency]

    onChange({ ...value, currencies })
  }

  return (
    <div class='flex flex-col gap-3'>
      <strong class='text-xs font-semibold tracking-wide text-base-content/40 uppercase'>
        {label}
      </strong>

      <div class='flex flex-wrap justify-between gap-2'>
        <RangeInputs
          value={value}
          onChange={(range) => onChange({ ...value, ...range })}
          monetary
        />

        <label class='flex flex-col gap-1 w-18'>
          <span class='text-xs text-base-content/50 font-semibold'>
            Moneda
          </span>

          <Select
            class='select-sm w-full'
            options={[...CURRENCIES]}
            value={value.currency}
            onChange={({ id }) => {
              const currency = CURRENCIES.find((c) => c === id)

              if (currency) {
                onChange({ ...value, currency })
              }
            }}
          />
        </label>
      </div>

      <div class='flex flex-col gap-1'>
        <span class='text-xs text-base-content/50 font-semibold'>
          Monedas originales
        </span>

        <div class='flex gap-2'>
          { CURRENCIES.map((currency) => (
            <button
              key={currency}
              type='button'
              aria-pressed={value.currencies.includes(currency)}
              class={`btn btn-sm flex-1 ${value.currencies.includes(currency) ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => toggleCurrency(currency)}
            >
              {currency}
            </button>
          )) }
        </div>
      </div>
    </div>
  )
}

interface Props {
  sale: PriceDraft
  cost: PriceDraft
  onSaleChange: (value: PriceDraft) => void
  onCostChange: (value: PriceDraft) => void
}

export function PricesSection ({ sale, cost, onSaleChange, onCostChange }: Props) {
  return (
    <section class='flex flex-col gap-4'>
      <span class='flex items-center justify-center gap-2 w-fit h-fit text-sm text-base-content/70 font-semibold'>
        <Icon class='size-4'>
          <IconDollar />
        </Icon>
        Precios
      </span>

      <PriceFields
        label='Venta'
        value={sale}
        onChange={onSaleChange}
      />

      <PriceFields
        label='Compra'
        value={cost}
        onChange={onCostChange}
      />
    </section>
  )
}
