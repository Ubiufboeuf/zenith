import { CURRENCIES } from '@/constants/currencyConstants'
import type { DraftField, DraftErrors, ProductDraft } from '@/lib/products/productDraft'

interface Props {
  draft: ProductDraft
  errors: DraftErrors
  onChange: (changes: Partial<ProductDraft>) => void
}

interface FieldProps extends Props {
  field: DraftField
  label: string
  placeholder?: string
  numeric?: boolean
  required?: boolean
}

export function ProductField ({ draft, errors, onChange, field, label, placeholder, numeric, required }: FieldProps) {
  return (
    <label class='flex min-w-0 flex-col gap-1.5'>
      <span class='text-sm text-base-content/70'>{label}{required && <span class='text-error'> *</span>}</span>
      <input
        class={`input w-full ${errors[field] ? 'input-error' : ''}`}
        value={draft[field]}
        placeholder={placeholder}
        inputMode={numeric ? 'decimal' : 'text'}
        onInput={(event) => onChange({ [field]: event.currentTarget.value })}
        aria-invalid={!!errors[field]}
      />
      { errors[field] && <span class='text-xs text-error'>{errors[field]}</span> }
    </label>
  )
}

interface PriceProps extends Props {
  field: 'costPrice' | 'salePrice'
  currency: 'costCurrency' | 'saleCurrency'
  label: string
}

export function ProductPriceField ({ draft, errors, onChange, field, currency, label }: PriceProps) {
  return (
    <div class='flex flex-col gap-1.5 min-w-0'>
      <label class='text-sm text-base-content/70' htmlFor={`product-${field}`}>{label} <span class='text-error'>*</span></label>
      <div class='join w-full'>
        <input
          id={`product-${field}`}
          class={`input join-item w-full min-w-0 ${errors[field] ? 'input-error' : ''}`}
          inputMode='decimal'
          placeholder='0,00'
          value={draft[field]}
          onInput={(event) => onChange({ [field]: event.currentTarget.value })}
        />
        <select
          aria-label={`Moneda de ${label.toLowerCase()}`}
          class={`select join-item w-24 shrink-0 ${errors[currency] ? 'select-error' : ''}`}
          value={draft[currency]}
          onChange={(event) => onChange({ [currency]: event.currentTarget.value })}
        >
          { CURRENCIES.map((value) => <option key={value}>{value}</option>) }
        </select>
      </div>
      { (errors[field] || errors[currency]) && <span class='text-xs text-error'>{errors[field] || errors[currency]}</span> }
    </div>
  )
}
