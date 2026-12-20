import { useLayoutEffect, useRef } from 'preact/hooks'
import { calculateLineTotal } from '@/lib/sales/newSaleUtils'
import type { LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'

export function SaleMirror ({ sale, close }: { sale: LinkedSale, close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const follow = useRef(true)

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  useLayoutEffect(() => {
    const element = list.current
    if (element && follow.current) element.scrollTop = element.scrollHeight
  }, [sale.items.length])

  return <dialog ref={dialog} aria-label='Modo espejo' onCancel={close}
    class='fixed inset-0 m-0 h-dvh w-dvw max-h-none max-w-none bg-base-100 text-base-content p-0 overflow-hidden open:flex flex-col backdrop:bg-base-100'>
    <div class='flex items-center justify-between gap-2 p-3 sm:px-8 border-b border-base-content/15'>
      <button class='btn btn-ghost' onClick={close}>← Volver</button>
      {sale.paused && <span role='status' class='text-warning'>Cobro en curso</span>}
    </div>
    <div ref={list} class='min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-10'
      onScroll={({ currentTarget: el }) => { follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40 }}>
      {!sale.items.length && <p class='py-8 text-center opacity-60'>Sin artículos</p>}
      <ul class='divide-y divide-base-content/15'>
        {sale.items.map(item => {
          const total = calculateLineTotal({ unitPriceAtMoment: item.price, quantity: item.quantity, discount: item.discount }, true)
          return <li key={item.id} class={`flex items-center justify-between gap-4 py-4 sm:py-6 ${item.enabled ? '' : 'opacity-50'}`}>
            <div class='min-w-0 flex-1 wrap-anywhere'>
              <strong class='text-lg sm:text-2xl'>{item.title}</strong>
              <div class='text-sm sm:text-lg tabular-nums text-base-content/70'>
                {item.quantity} × {formatCurrency(item.price, item.currency)}
                {item.discount ? ' · −' + item.discount + ' %' : ''}
              </div>
            </div>
            {item.enabled
              ? <strong class='text-lg sm:text-2xl tabular-nums max-w-1/2 text-right wrap-anywhere'>{formatCurrency(total, item.currency)}</strong>
              : <span>Deshabilitado</span>}
          </li>
        })}
      </ul>
    </div>
    <footer class='flex flex-wrap items-center justify-between gap-2 bg-base-200 border-t border-base-content/15 px-4 py-5 sm:px-10 sm:py-8'>
      <span class='text-lg sm:text-2xl'>Total</span>
      <strong class='text-3xl sm:text-5xl tabular-nums wrap-anywhere' aria-live='polite'>{formatCurrency(sale.total, sale.currency)}</strong>
    </footer>
  </dialog>
}
