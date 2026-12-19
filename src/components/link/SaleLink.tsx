import type { LinkDevice } from '@/types/linkTypes'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { link } from '@/models/link'
import { shareSale } from '@/lib/link/shareSale'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconConnection } from '../ui/Icons'
import { HostPanel, statusText } from './HostPanel'

export function SaleLink ({ draftId }: { draftId: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [guest, setGuest] = useState<LinkDevice | undefined>(link.getDevices()[0])
  const [status, setStatus] = useState(link.getStatus())
  const [inviting, setInviting] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const off = link.on('status:change', setStatus)
    const connected = link.on('device:connected', device => {
      if (device.role !== 'guest') return
      setGuest(device)
      setInviting(false)
      dialog.current?.close()
    })
    const disconnected = link.on('device:disconnected', () => {
      setGuest(undefined)
      setNotice('')
      dialog.current?.close()
    })
    return () => {
      off()
      connected()
      disconnected()
      link.disconnect()
    }
  }, [])

  useLayoutEffect(() => {
    if (guest) return shareSale(link, draftId, guest.id, setNotice)
  }, [draftId, guest])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  function open () {
    if (!guest) {
      setInviting(true)
      link.connect()
    }
    dialog.current?.showModal()
  }

  return <>
    <div class='mobile:col-span-2 desktop:ml-auto flex items-center gap-3 min-w-0'>
      {notice && <span role='status' class='text-sm text-accent truncate mobile:fixed mobile:top-16 mobile:inset-x-0 mobile:bg-base-100 mobile:p-3 mobile:z-30'>{notice}</span>}
      <Button class='mobile:w-full desktop:btn-sm' fill='soft' color={guest ? 'accent' : undefined} onClick={open}>
        <Icon class='size-4'><IconConnection /></Icon>
        {guest ? 'Link · ' + guest.name : 'Link'}
      </Button>
    </div>
    <dialog ref={dialog} class='modal' onClose={() => {
      setInviting(false)
      if (!link.getDevices().length) link.disconnect()
    }}>
      <div class='modal-box max-w-md flex flex-col gap-4'>
        <h2 class='font-semibold'>Zenith Link · Venta actual</h2>
        {guest ? <>
          <p>{guest.name} puede agregar artículos y modificar precios, descuentos y cantidades de esta venta.</p>
          <Button color='error' fill='soft' onClick={() => link.disconnect()}>Desvincular</Button>
        </> : inviting && <>
          <p class='text-sm'>Quien se vincule podrá ver y editar los artículos de esta venta. El cobro queda en este equipo.</p>
          {status === 'connected' || status === 'waiting' ? <HostPanel /> : <p role='status'>{statusText[status]}</p>}
        </>}
        <Button fill='ghost' onClick={() => dialog.current?.close()}>Cerrar</Button>
      </div>
    </dialog>
  </>
}
