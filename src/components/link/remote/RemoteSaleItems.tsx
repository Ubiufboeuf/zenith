import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedPreview, LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { Button } from '../../ui/Button'

function display (value: number, field: LinkedPreview['field'], currency: LinkedSale['currency']) {
  if (field === 'price') return formatCurrency(value, currency)
  return value.toLocaleString('es-UY', { maximumFractionDigits: 8 }) + (field === 'discount' ? ' %' : '')
}

export function RemoteSaleItems ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { preview, selected, setSelected, setPreview, run } = controller
  const rows = new Map(preview?.rows.map(row => [row.id, row]))
  const chosen = preview?.rows.filter(row => selected.includes(row.id)) ?? []
  const changes = chosen.filter(row => row.next !== row.previous).length
  const invalid = chosen.some(row => row.error || row.next === undefined)
  const field = preview?.field

  return (
    <div class='min-w-0 flex flex-col gap-3 lg:border-l lg:pl-5 border-base-content/15'>
      {!sale.items.length && <p class='text-sm opacity-60 text-center'>Sin artículos</p>}
      {preview && <div class='flex gap-2 items-center text-sm'>
        <strong class='mr-auto'>{field === 'price' ? 'Precio unitario' : field === 'quantity' ? 'Cantidad' : 'Descuento'}</strong>
        <Button size='xs' onClick={() => setSelected(sale.items.filter(item => item.enabled).map(item => item.id))}>Todos</Button>
        <Button size='xs' onClick={() => setSelected([])}>Ninguno</Button>
      </div>}
      <div class='divide-y divide-base-content/15 max-h-[38dvh] lg:max-h-[55dvh] overflow-y-auto'>
        {sale.items.map(item => {
          const row = rows.get(item.id)
          return <label key={item.id} class='flex items-center gap-3 py-2 text-sm'>
            {row && <input type='checkbox' class='checkbox checkbox-accent checkbox-sm' disabled={!item.enabled}
              checked={selected.includes(item.id)} onChange={e => setSelected(e.currentTarget.checked
                ? [...selected, item.id] : selected.filter(id => id !== item.id))} />}
            <div class='flex-1 min-w-0'>
              <strong class='block wrap-anywhere'>{item.title}</strong>
              {!item.enabled && <small>Deshabilitado</small>}
              {row && field ? <div class='tabular-nums'>
                {display(row.previous, field, item.currency)} → <strong class='text-accent'>{row.next === undefined ? '—' : display(row.next, field, item.currency)}</strong>
                {row.error && <small class='block text-error'>{row.error}</small>}
                {field === 'price' && row.next === 0 && <small class='block text-warning'>El precio quedará en cero</small>}
              </div> : <div class='text-base-content/70'>{item.quantity} × {formatCurrency(item.price, item.currency)}{item.discount ? ' · −' + item.discount + ' %' : ''}</div>}
            </div>
          </label>
        })}
      </div>
      {preview && <div class='flex gap-2'>
        <Button fill='ghost' onClick={() => setPreview(undefined)}>Cancelar</Button>
        <Button color='accent' class='flex-1' disabled={invalid || !changes} onClick={() => run('apply')}>Aplicar ({changes})</Button>
      </div>}
    </div>
  )
}
