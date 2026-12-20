import { grant, Permissions } from './LinkPresence'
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
  const pairing = useRef(false)
  const [guest, setGuest] = useState<LinkDevice>()
  const [shared, setShared] = useState(false)
  const [status, setStatus] = useState(link.getStatus())
  const [inviting, setInviting] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const off = link.on('status:change', setStatus)
    function refresh () {
      const device = link.getDevices()[0]
      if (device?.role !== 'guest') return
      setGuest(device)
      if (pairing.current) {
        sessionStorage.setItem(grant, device.id)
      }
      if (sessionStorage.getItem(grant) === device.id) {
        sessionStorage.setItem(grant, device.id + ':' + draftId)
        pairing.current = false
        setInviting(false)
        dialog.current?.close()
      }
      setShared(sessionStorage.getItem(grant) === device.id + ':' + draftId)
    }
    refresh()
    const connected = link.on('session:change', refresh)
    window.addEventListener('link:share', refresh)
    const disconnected = link.on('device:disconnected', () => {
      setGuest(undefined)
      setShared(false)
      setNotice('')
      dialog.current?.close()
    })
    return () => {
      off()
      connected()
      disconnected()
      window.removeEventListener('link:share', refresh)
    }
  }, [draftId])

  useLayoutEffect(() => {
    if (guest?.connected && shared) return shareSale(link, draftId, guest.id, setNotice, crypto.getRandomValues(new Uint32Array(1))[0])
  }, [draftId, guest, shared])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  function open () {
    if (link.isGuest()) {
      location.assign('/link')
      return
    }
    if (!guest) {
      pairing.current = true
      setInviting(true)
      link.connect()
    }
    dialog.current?.showModal()
  }

  const label = guest ? 'Link · ' + (shared ? guest.name : 'Compartir') : 'Link'
  return <>
    <div class='mobile:col-span-2 desktop:ml-auto flex items-center gap-3 min-w-0'>
      {notice && <span role='status' class='text-sm text-accent truncate mobile:sr-only'>{notice}</span>}
      <Button title={label} class='mobile:w-full desktop:btn-sm shrink-0' fill='soft' color={guest ? 'accent' : undefined} onClick={open}>
        <Icon class='size-4'><IconConnection /></Icon>
        <span class={notice ? 'mobile:sr-only' : ''}>{label}</span>
        {notice && <span aria-hidden='true' class='desktop:hidden truncate'>{notice}</span>}
      </Button>
    </div>
    <dialog ref={dialog} class='modal' onClose={() => {
      setInviting(false)
      if (pairing.current && !link.getDevices().length) link.disconnect()
      pairing.current = false
    }}>
      <div class='modal-box max-w-md flex flex-col gap-4'>
        {guest ? <>
          <Permissions guest={guest.id} />
          {shared && <p>{guest.name} puede agregar artículos y modificar precios, descuentos y cantidades de esta venta.</p>}
          <Button onClick={() => {
            if (shared) sessionStorage.removeItem(grant)
            else sessionStorage.setItem(grant, guest.id + ':' + draftId)
            setShared(!shared)
            dialog.current?.close()
          }}>{shared ? 'Dejar de compartir' : 'Compartir esta venta'}</Button>
          <Button color='error' fill='soft' onClick={() => link.leaveSession().catch(() => setNotice('No se pudo confirmar la desvinculación.'))}>Desvincular</Button>
        </> : inviting && <>
          <p class='text-sm'>Quien se vincule podrá ver y editar los artículos de esta venta. El cobro queda en este equipo.</p>
          {status === 'connected' || status === 'waiting' ? <HostPanel /> : <p role='status'>{statusText[status]}</p>}
        </>}
        <Button fill='ghost' onClick={() => dialog.current?.close()}>Cerrar</Button>
      </div>
    </dialog>
  </>
}
