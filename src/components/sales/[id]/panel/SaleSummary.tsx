import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { useSaleStore } from '@/stores/salesStore'
import { formatCurrency } from '@/utils/currencies'

export function SaleSummary () {
  const sale = useSaleStore((state) => state.sale)
  console.log(sale)
  
  const currency = sale?.currency || DEFAULT_CURRENCY
  const subtotal = sale?.subtotal ?? (sale?.total ?? 0) + (sale?.totalDiscount ?? 0)
  const discounts = sale?.totalDiscount // Total y General discounts se guardan todavía se guardan como 0
  const net = null // No se guarda el neto gravado, no se puede calcular sin el IVA, que no se guarda tampoco
  const iva = null // No se guarda el IVA, no se puede calcular sin el neto gravado, que no se guarda tampoco
  const total = sale?.total
  
  return (
    <div class='flex flex-col gap-2 mt-auto mb-2'>
      {/* Title */}
      <div class='flex items-center gap-2'>
        <div class='w-4 h-px bg-base-content/20'></div>
        <strong class='w-fit text-sm font-semibold text-base-content/60'>Resumen</strong>
        <div class='flex-1 h-px bg-base-content/20'></div>
      </div>

      {/* Content */}
      <div class='flex flex-col gap-2'>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Subtotal</span>
          <span class='text-base-content font-semibold'>{formatCurrency(subtotal, currency)}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Descuentos</span>
          <span class='text-secondary'>{discounts != null ? `- ${formatCurrency(discounts, currency)}` : '—'}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>Neto gravado</span>
          <span>{net != null ? formatCurrency(net, currency) : '—'}</span>
        </div>
        <div class='flex justify-between text-sm text-base-content/70'>
          <span>IVA</span>
          <span>{iva != null ? formatCurrency(iva, currency) : '—'}</span>
        </div>
      </div>
      <div>
        <div class='flex justify-between items-center text-sm h-fit text-base-content/70'>
          <strong class='flex h-full items-center pt-1'>Total</strong>
          <span class='text-xl text-primary font-semibold border-t border-base-content/40 pt-1'>{total != null ? formatCurrency(total, currency) : '—'}</span>
        </div>
      </div>
    </div>
  )
}
