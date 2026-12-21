import { Permissions } from './Permissions'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconConnection } from '../ui/Icons'
import { HostPanel } from './HostPanel'
import { statusText } from '@/lib/link/presentation'
import { useSaleLink } from '@/hooks/link/useSaleLink'

export function SaleLink ({ draftId }: { draftId: string }) {
  const { dialog, guest, shared, status, inviting, notice, open, close, toggleShare } = useSaleLink(draftId)

  const label = guest ? (shared ? 'Venta compartida' : 'Compartir venta') : 'Vincular venta'
  return <>
    <div class='mobile:col-span-2 desktop:ml-auto flex items-center gap-3 min-w-0'>
      {notice && <span role='status' class='text-sm text-accent truncate mobile:sr-only'>{notice}</span>}
      <Button title={label} class='mobile:w-full desktop:btn-sm shrink-0' fill='soft' color={guest ? 'accent' : undefined} onClick={open}>
        <Icon class='size-4'><IconConnection /></Icon>
        <span class={notice ? 'mobile:sr-only' : ''}>{label}</span>
        {notice && <span aria-hidden='true' class='desktop:hidden truncate'>{notice}</span>}
      </Button>
    </div>
    <dialog ref={dialog} class='modal' onClose={close}>
      <div class='modal-box max-w-md flex flex-col gap-4'>
        {guest ? <>
          <Permissions guest={guest.id} />
          {shared && <p>{guest.name} puede agregar artículos y modificar precios, descuentos y cantidades de esta venta.</p>}
          <Button onClick={toggleShare}>{shared ? 'Dejar de compartir' : 'Compartir esta venta'}</Button>
        </> : inviting && <>
          <p class='text-sm'>Quien se vincule podrá ver y editar los artículos de esta venta. El cobro queda en este equipo.</p>
          {status === 'connected' || status === 'waiting' ? <HostPanel /> : <p role='status'>{statusText[status]}</p>}
        </>}
        <Button fill='ghost' onClick={() => dialog.current?.close()}>Cerrar</Button>
      </div>
    </dialog>
  </>
}
