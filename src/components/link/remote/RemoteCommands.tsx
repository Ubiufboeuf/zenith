import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import type { LinkedSale } from '@/types/linkTypes'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { IconBoxes } from '../../ui/Icons'
import { CameraButton } from '@/components/ui/camera/CameraButton'
import { MODALS } from '@/stores/modalStore'

const examples = [
  ['Precio +10 %', 'aumentar precios un 10%'],
  ['Cantidad ×2', 'duplicar cantidades'],
  ['Descuento 10 %', 'descuento por artículo del 10%'],
  ['Restablecer', 'restablecer precios']
]

export function RemoteCommands ({ controller, sale }: { controller: RemoteSaleController, sale: LinkedSale }) {
  const { enter, prepareScanner, code, setCode, query, edit, preview, run } = controller

  return (
    <div class='min-w-0 flex flex-col gap-3'>
      <Button fill='soft' onClick={() => enter('products')}>
        <Icon class='size-5'><IconBoxes /></Icon>Agregar productos
      </Button>
      <form class='flex gap-2' onSubmit={event => { event.preventDefault(); if (code.trim()) void run('scan', code.trim()) }}>
        <input class='input w-full min-w-0' aria-label='Código de producto' placeholder='Código de producto' value={code} maxLength={128} onInput={e => setCode(e.currentTarget.value)} />
        {code.trim() ? <button class='btn btn-soft btn-accent'>Agregar</button> :
          <CameraButton
            modal={MODALS.CAMERA_LINK_SALE}
            class='btn-outline btn-square border-base-content/20'
            beforeOpen={prepareScanner}
          />}
      </form>
      {sale.items.length > 0 && <form class='flex flex-col gap-2 border-t border-base-content/15 pt-3' onSubmit={event => { event.preventDefault(); if (query.trim()) void run('query') }}>
        <input id='remote-command' aria-label='Operación sobre artículos' class='input w-full' value={query} maxLength={250} placeholder='Precio, cantidad o descuento…' onInput={e => edit(e.currentTarget.value)} />
        <div class='grid grid-cols-2 gap-1'>
          {examples.map(([title, text]) => <button type='button' key={title} class='btn btn-sm btn-soft' onClick={() => edit(text)}>{title}</button>)}
        </div>
        {!preview && <button class='btn btn-accent btn-soft' disabled={!query.trim()}>Vista previa</button>}
      </form>}
    </div>
  )
}
