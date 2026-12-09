import { useNewSaleStore } from '@/stores/newSaleStore'
import type { SaleDraftData } from '@/types/sales/saleDraftTypes'

type SaleState = ReturnType<typeof useNewSaleStore.getState>

export function getSaleDraftData (state: SaleState = useNewSaleStore.getState()): SaleDraftData {
  return {
    listedItems: state.listedItems,
    payments: state.payments,
    documentType: state.documentType,
    saleType: state.saleType,
    currency: state.currency,
    generalDiscount: state.generalDiscount,
    generalDiscountType: state.generalDiscountType
  }
}

export function hasSaleDraftChanged (state: SaleState, previous: SaleState): boolean {
  return (
    state.listedItems !== previous.listedItems ||
    state.payments !== previous.payments ||
    state.documentType !== previous.documentType ||
    state.saleType !== previous.saleType ||
    state.currency !== previous.currency ||
    state.generalDiscount !== previous.generalDiscount ||
    state.generalDiscountType !== previous.generalDiscountType
  )
}
