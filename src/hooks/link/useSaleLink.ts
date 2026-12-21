import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { LinkDevice } from '@/types/linkTypes'
import { link } from '@/models/link'
import { shareSale } from '@/lib/link/shareSale'
import { grant } from '@/lib/link/permissions'

export function useSaleLink (draftId: string) {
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


  function close () {
    setInviting(false)
    if (pairing.current && !link.getDevices().length) link.disconnect()
    pairing.current = false
  }

  function toggleShare () {
    if (!guest) return
    if (shared) sessionStorage.removeItem(grant)
    else sessionStorage.setItem(grant, guest.id + ':' + draftId)
    setShared(!shared)
    dialog.current?.close()
  }

  return { dialog, guest, shared, status, inviting, notice, open, close, toggleShare }
}
