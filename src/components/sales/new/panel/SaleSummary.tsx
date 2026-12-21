import { Select } from '@/components/ui/Select'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { useEffect } from 'preact/hooks'
import type { ListedItem } from '@/types/sales/listedItemTypes'
import { calculateSaleSummary } from '@/lib/sales/newSaleUtils'
import { convertToCurrency, getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import type { TargetedInputEvent } from 'preact'
import { DEFAULT_CURRENCY, DISCOUNT_TYPES } from '@/constants/currencyConstants'
import type { DiscountType } from '@/types/currencyTypes'

interface Props {
  showTotal?: boolean
  mobile?: boolean
}

export function SaleSummary ({ showTotal = true, mobile = false }: Props = {}) {
  const listedItems = useNewSaleStore((state) => state.listedItems)

  const subtotal = useNewSaleStore((state) => state.subtotal)
  const setSubtotal = useNewSaleStore((state) => state.setSubtotal)

  const generalDiscount = useNewSaleStore((state) => state.generalDiscount) ?? 0
  const setGeneralDiscount = useNewSaleStore((state) => state.setGeneralDiscount)

  const generalDiscountType = useNewSaleStore((state) => state.generalDiscountType)
  const setGeneralDiscountType = useNewSaleStore((state) => state.setGeneralDiscountType)
  const setGeneralDiscountAmount = useNewSaleStore((state) => state.setGeneralDiscountAmount)

  const totalDiscount = useNewSaleStore((state) => state.totalDiscount) ?? 0
  const setTotalDiscount = useNewSaleStore((state) => state.setTotalDiscount)

  const taxableNet = useNewSaleStore((state) => state.taxableNet)
  const setTaxableNet = useNewSaleStore((state) => state.setTaxableNet)

  const exemptNet = useNewSaleStore((state) => state.exemptNet)
  const setExemptNet = useNewSaleStore((state) => state.setExemptNet)

  const ivaAmount = useNewSaleStore((state) => state.ivaAmount)
  const setIvaAmount = useNewSaleStore((state) => state.setIvaAmount)

  const total = useNewSaleStore((state) => state.total)
  const setTotal = useNewSaleStore((state) => state.setTotal)

  const saleCurrency = useNewSaleStore((state) => state.currency)

  const displayTotal = getAmountToDisplayFromDefaultCurrency(total, saleCurrency, 2, 2)
  const displaySubtotal = getAmountToDisplayFromDefaultCurrency(subtotal, saleCurrency, 2, 2)
  const displayTotalDiscount = getAmountToDisplayFromDefaultCurrency(totalDiscount, saleCurrency, 2, 2)
  const displayTaxableNet = getAmountToDisplayFromDefaultCurrency(taxableNet, saleCurrency, 2, 2)
  const displayExemptNet = getAmountToDisplayFromDefaultCurrency(exemptNet, saleCurrency, 2, 2)
  const displayIvaAmount = getAmountToDisplayFromDefaultCurrency(ivaAmount, saleCurrency, 2, 2)

  function updateSummary (listedItems: ListedItem[]) {
    const currency = saleCurrency ?? DEFAULT_CURRENCY

    const summary = calculateSaleSummary(
      listedItems,
      generalDiscount,
      generalDiscountType,
      currency
    )

    function toDefaultCurrency (amount: number) {
      return Math.round(
        convertToCurrency(amount, currency, DEFAULT_CURRENCY)
      )
    }

    setSubtotal(toDefaultCurrency(summary.subtotal))
    setGeneralDiscountAmount(toDefaultCurrency(summary.generalDiscountAmount))
    setTotalDiscount(toDefaultCurrency(summary.totalDiscount))
    setTaxableNet(toDefaultCurrency(summary.taxableNet))
    setExemptNet(toDefaultCurrency(summary.exemptNet))
    setIvaAmount(toDefaultCurrency(summary.ivaAmount))
    setTotal(toDefaultCurrency(summary.total))
  }

  function handleInput (event: TargetedInputEvent<HTMLInputElement>) {
    setGeneralDiscount(Number(event.currentTarget.value) || 0)
  }

  useEffect(() => {
    updateSummary(listedItems)
  }, [listedItems, generalDiscount, generalDiscountType, saleCurrency])

  return (
    <div class='flex flex-col gap-2'>
      {/* Title */}
      {mobile ? (
        <h2 class='text-sm font-semibold text-base-content/70'>Resumen</h2>
      ) : (
        <div class='flex items-center gap-2'>
          <div class='w-4 h-px bg-base-content/20'></div>
          <strong class='w-fit text-sm font-semibold text-base-content/60'>Resumen</strong>
          <div class='flex-1 h-px bg-base-content/20'></div>
        </div>
      )}

      {/* Content */}
      <div class={`flex flex-col ${mobile ? 'gap-3' : 'gap-2'}`}>
        <div class='flex justify-between items-center gap-2 pb-2 text-sm text-base-content/70'>
          <input
            type='number'
            class={mobile ? 'input flex-1 min-w-0 h-11 rounded-lg border-base-content/20 bg-base-200' : 'input input-sm'}
            placeholder='Descuento general'
            value={generalDiscount || ''}
            onInput={handleInput}
          />
          <Select
            options={[...DISCOUNT_TYPES]}
            class={mobile ? 'w-20 shrink-0 h-11 rounded-lg border-base-content/20 bg-base-200 font-semibold' : 'select-sm w-16 font-semibold'}
            value={generalDiscountType}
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
          <span>Neto exento</span>
          <span>{displayExemptNet}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>IVA</span>
          <span>{displayIvaAmount}</span>
        </div>
      </div>
      {showTotal && (
        <div>
          <div class='flex justify-between items-center text-sm h-fit text-base-content/70'>
            <strong class='flex h-full items-center pt-1'>Total</strong>
            <span class='text-xl text-primary font-semibold border-t border-base-content/40 pt-1'>{displayTotal}</span>
          </div>
        </div>
      )}
    </div>
  )
}
