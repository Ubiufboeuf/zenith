import type { ComponentChildren } from 'preact'
import type { RemoteSaleController } from '@/hooks/link/useRemoteSale'
import { destinations } from '@/types/linkTypes'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { IconCart, IconPlus, IconList, IconBoxes, IconTable } from '../../ui/Icons'
import { PhotoSender } from '../PhotoSender'
import { RemoteProductScanner } from './RemoteProductScanner'
import { CameraButton } from '@/components/ui/camera/CameraButton'
import { MODALS } from '@/stores/modalStore'

export function RemoteHub ({ controller, disconnect }: { controller: RemoteSaleController, disconnect: ComponentChildren }) {
  const { host, sale, asking, error, enter, prepareScanner, navigate } = controller

  const routes = [['sale', IconCart], ['product', IconPlus], ['sales', IconList], ['products', IconBoxes]] as const
  const actions = [
    ['products', 'Agregar productos', IconBoxes],
    ['mirror', 'Modo espejo', IconTable]
  ] as const
  const editor = host?.context === 'product' ? host.editor : undefined
  const catalog = host?.context === 'products'
  const canSendPhoto = editor || host?.context === 'camera'
  const hasActions = host?.connected && (sale || canSendPhoto || catalog)
  return <div class='link-hub grid grid-cols-1 gap-3 sm:gap-5 sm:has-[.link-actions]:grid-cols-2'>
    {hasActions && <div class='link-actions flex flex-col gap-2 min-w-0'>
      {(editor || catalog) && <RemoteProductScanner key={editor ?? 'catalog'} editor={editor} />}
      {canSendPhoto && <PhotoSender />}
      {sale?.paused && <span class='text-sm text-warning'>Cobro en curso · Solo lectura</span>}
      { sale && (
        <CameraButton
          modal={MODALS.CAMERA_LINK_SALE}
          label='Cámara'
          disabled={asking || sale.paused}
          beforeOpen={prepareScanner}
        />
      ) }
      {sale && actions.map(([target, label, Glyph]) => <Button key={target} fill='soft'
        disabled={asking || (sale.paused && target !== 'mirror')} onClick={() => enter(target)}>
        <Icon class='size-5'><Glyph /></Icon>{label}
      </Button>)}
    </div>}
    <nav aria-label='Navegación del anfitrión' class={`grid gap-1 content-start ${hasActions
      ? 'border-base-content/15 border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4' : 'sm:grid-cols-2'}`}>
      {routes.map(([target, Glyph]) => <button key={target}
        class='btn btn-ghost justify-start gap-3' disabled={asking || !host?.connected || (target !== 'sale' && target === host?.context)}
        onClick={() => navigate(target)}>
        <Icon class='size-5 opacity-70'><Glyph /></Icon>
        <span class='flex-1 text-left'>{destinations[target].label}</span>
        {target === host?.context ? <span class='size-2 rounded-full bg-success' /> : <span class='opacity-60'>→</span>}
      </button>)}
    </nav>
    <div class='col-span-full grid'>{disconnect}</div>
    {asking && <p role='status' class='col-span-full text-sm'>Esperando autorización…</p>}
    {error && <p role='alert' class='col-span-full text-sm text-error'>{error}</p>}
  </div>
}
