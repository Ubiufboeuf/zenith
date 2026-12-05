import { Select } from '@/components/ui/Select'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { useEffect, useState } from 'preact/hooks'
import type { ListedItem } from '../ListView'
import { calculateLineIva, calculateLineNet, calculateLineTotal } from '@/lib/sales/newSaleUtils'
import { convertToCurrency, getAmountToDisplayFromUYU } from '@/lib/currencies'
import type { TargetedInputEvent } from 'preact'
import { toMinorUnits } from '@/utils/currencies'
import { DEFAULT_CURRENCY, DISCOUNT_TYPES } from '@/constants/currencyConstants'
import type { DiscountType } from '@/types/currencyTypes'

export function SaleSummary () {
  const listedItems = useNewSaleStore((state) => state.listedItems)
  const subtotal = useNewSaleStore((state) => state.subtotal)
  const setSubtotal = useNewSaleStore((state) => state.setSubtotal)
  
  const [localGeneralDiscount, setLocalGeneralDiscount] = useState<number>(0)
  const setGeneralDiscount = useNewSaleStore((state) => state.setGeneralDiscount)
  const generalDiscountType = useNewSaleStore((state) => state.generalDiscountType)
  const setGeneralDiscountType = useNewSaleStore((state) => state.setGeneralDiscountType)
  const setGeneralDiscountAmount = useNewSaleStore((state) => state.setGeneralDiscountAmount)
  
  const [localTotalDiscount, setLocalTotalDiscount] = useState<number>(0)
  const setTotalDiscount = useNewSaleStore((state) => state.setTotalDiscount)
  
  const taxableNet = useNewSaleStore((state) => state.taxableNet)
  const setTaxableNet = useNewSaleStore((state) => state.setTaxableNet)

  // const exemptNet = useNewSaleStore((state) => state.exemptNet)
  // const setExemptNet = useNewSaleStore((state) => state.setExemptNet)

  const ivaAmount = useNewSaleStore((state) => state.ivaAmount)
  const setIvaAmount = useNewSaleStore((state) => state.setIvaAmount)
  
  const total = useNewSaleStore((state) => state.total)
  const setTotal = useNewSaleStore((state) => state.setTotal)
  const saleCurrency = useNewSaleStore((state) => state.currency)

  const displayTotal = getAmountToDisplayFromUYU(total, saleCurrency, 2, 2)
  const displaySubtotal = getAmountToDisplayFromUYU(subtotal, saleCurrency, 2, 2)
  const displayTotalDiscount = getAmountToDisplayFromUYU(localTotalDiscount, saleCurrency, 2, 2)
  const displayTaxableNet = getAmountToDisplayFromUYU(taxableNet, saleCurrency, 2, 2)
  const displayIvaAmount = getAmountToDisplayFromUYU(ivaAmount, saleCurrency, 2, 2)

  function updateSummary (listedItems: ListedItem[]) {
    let rawSubtotal = 0
    let taxableNetSum = 0
    let ivaAmountSum = 0
    let itemsTotal = 0

    for (const listedItem of listedItems) {
      if (!listedItem.enabled || listedItem.unitPriceAtMoment === 0) continue
      
      const currency = listedItem.product.saleCurrency

      rawSubtotal += convertToCurrency(calculateLineTotal(listedItem, false), currency, DEFAULT_CURRENCY)
      taxableNetSum += convertToCurrency(calculateLineNet(listedItem, true), currency, DEFAULT_CURRENCY)
      ivaAmountSum += convertToCurrency(calculateLineIva(listedItem, true), currency, DEFAULT_CURRENCY)
      itemsTotal += convertToCurrency(calculateLineTotal(listedItem, true), currency, DEFAULT_CURRENCY)
    }
    
    const generalDiscountAmount = generalDiscountType === '%'
      ? Math.round(itemsTotal * (localGeneralDiscount / 100))
      : toMinorUnits(localGeneralDiscount)

    const finalTotal = Math.max(0, itemsTotal - generalDiscountAmount)
    
    const lineDiscounts = rawSubtotal - itemsTotal
    const totalDiscountValue = lineDiscounts + generalDiscountAmount

    setSubtotal(Math.round(rawSubtotal))
    setGeneralDiscount(localGeneralDiscount)
    setGeneralDiscountAmount(generalDiscountAmount)
    setLocalTotalDiscount(Math.round(totalDiscountValue))
    setTotalDiscount(Math.round(totalDiscountValue))
    setTaxableNet(Math.round(taxableNetSum))
    setIvaAmount(Math.round(ivaAmountSum))
    setTotal(Math.round(finalTotal))
  }

  function handleInput (event: TargetedInputEvent<HTMLInputElement>) {
    const input = event.currentTarget
    if (!input) return
    setLocalGeneralDiscount(Number(input.value) || 0)
  }

  useEffect(() => {
    updateSummary(listedItems)
  }, [listedItems, localGeneralDiscount, generalDiscountType])
  
  return (
    <div class='flex flex-col gap-2'>
      {/* Title */}
      <div class='flex items-center gap-2'>
        <div class='w-4 h-px bg-base-content/20'></div>
        <strong class='w-fit text-sm font-semibold text-base-content/60'>Resumen</strong>
        <div class='flex-1 h-px bg-base-content/20'></div>
      </div>

      {/* Content */}
      <div class='flex flex-col gap-2'>
        <div class='flex justify-between items-center gap-2 pb-2 text-sm text-base-content/70'>
          <input 
            type='number' 
            class='input input-sm' 
            placeholder='Descuento general' 
            onInput={handleInput} 
          />
          <Select
            options={[...DISCOUNT_TYPES]}
            class='select-sm w-16 font-semibold'
            defaultValue='%'
            onChange={(option) => {
              setGeneralDiscountType(option.id as DiscountType)
            }}
          />
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Subtotal</span>
          <span class='text-base-content font-semibold'>{displaySubtotal}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Descuentos</span>
          <span class='text-secondary'>{displayTotalDiscount}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Neto gravado</span>
          <span>{displayTaxableNet}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>IVA</span>
          <span>{displayIvaAmount}</span>
        </div>
      </div>
      <div>
        <div class='flex justify-between items-center text-sm h-fit text-base-content/70'>
          <strong class='flex h-full items-center pt-1'>Total</strong>
          <span class='text-xl text-primary font-semibold border-t border-base-content/40 pt-1'>{displayTotal}</span>
        </div>
      </div>
    </div>
  )
}
