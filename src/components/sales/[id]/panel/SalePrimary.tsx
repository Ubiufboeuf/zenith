import { saleDocument } from '@/lib/print/actions'
import { useState } from 'preact/hooks'
import { useSaleStore } from '@/stores/salesStore'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconDots, IconPrinter } from '@/components/ui/Icons'

export function SalePrimary () {
  const sale = useSaleStore((state) => state.sale)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const completed = sale?.status === 'COMPLETED'

  return (
    <div class='flex flex-col gap-2'>
      <div class='w-full h-fit flex items-center justify-between'>
        <span class='font-semibold text-xs text-[10px] text-base-content/60 uppercase tracking-widest'>Venta seleccionada</span>
        <span class='badge badge-success badge-soft text-xs font-semibold'>{completed ? 'Completada' : sale?.status ?? '…'}</span>
      </div>
      <h1 class='text-lg'>Venta {sale ? '#' + sale.id.slice(0, 8) : '…'}</h1>
      <span class='text-xs text-base-content/60'>{sale && new Date(sale.createdAt).toLocaleString('es-UY', { timeZone: 'America/Montevideo' })}</span>
      <div class='w-full h-fit flex justify-between items-center gap-2'>
        <Button
          disabled={!completed || busy}
          onClick={async () => {
            if (!sale || !completed || busy) return
            setBusy(true)
            setFailed(false)
            try {
              const doc = await saleDocument(sale)
              doc.print()
            } catch {
              setFailed(true)
            } finally {
              setBusy(false)
            }
          }}
          fill='outline'
          class='group not-shr:border-base-content/20 text-base-content/60 shr:text-base-content focus-visible:text-base-content flex-1 font-normal'>
          <Icon class='size-5 text-base-content opacity-60 group-shr:opacity-100 group-focus-visible:opacity-100 transition-opacity'>
            <IconPrinter />
          </Icon>
          Imprimir
        </Button>
        <Button fill='outline' shape='square' class='group not-shr:border-base-content/20 text-base-content/60 shr:text-base-content focus-visible:text-base-content'>
          <Icon class='size-5 text-base-content opacity-60 group-shr:opacity-100 group-focus-visible:opacity-100 transition-opacity'>
            <IconDots />
          </Icon>
        </Button>
      </div>
      {failed && <p role='alert'>No se pudo imprimir la venta.</p>}
    </div>
  )
}
