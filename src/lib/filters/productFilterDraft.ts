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
