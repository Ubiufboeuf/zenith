import type { CURRENCIES, DISCOUNT_TYPES } from '@/constants/currencyConstants'

export type Currency = typeof CURRENCIES[number]
export type DiscountType = typeof DISCOUNT_TYPES[number]
