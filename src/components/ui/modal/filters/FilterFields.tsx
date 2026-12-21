import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import type { Currency } from '@/types/currencyTypes'

interface ChoicesProps<T extends string> {
  name: string
  label: string
  options: readonly T[]
  getLabel?: (value: T) => string | undefined
}

export function Choices<T extends string> ({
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

export function CurrencyChoices ({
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

export function RangeFields ({ name, label, monetary = false }: RangeProps) {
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
