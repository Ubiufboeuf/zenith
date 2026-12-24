import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { LinkDevice } from '@/types/linkTypes'
import { link } from '@/models/link'
import { shareSale } from '@/lib/link/shareSale'
import { grant } from '@/lib/link/permissions'

export function useSaleLink (draftId: string) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pairing = useRef(false)
  const [guests, setGuests] = useState<LinkDevice[]>([])
  const [shares, setShares] = useState<string[]>([])
  const [selected, select] = useState('')
  const guest = guests.find(device => device.id === selected) ?? guests.at(0)
  const shared = !!guest && shares.includes(guest.id)
  const [status, setStatus] = useState(link.getStatus())
  const [inviting, setInviting] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const off = link.on('status:change', setStatus)
    function refresh () {
      const devices = link.getDevices().filter(device => device.role === 'guest')
      setGuests(devices)
      const target = pairing.current ? devices.at(0)?.id : sessionStorage.getItem(grant)
      if (target && devices.some(device => device.id === target)) {
        sessionStorage.setItem(grant + ':' + target, draftId)
        sessionStorage.removeItem(grant)
        select(target)
        pairing.current = false
        setInviting(false)
        dialog.current?.close()
      }
      setShares(devices.filter(device => sessionStorage.getItem(grant + ':' + device.id) === draftId).map(device => device.id))
    }
    refresh()
    const connected = link.on('session:change', refresh)
    window.addEventListener('link:share', refresh)
    return () => {
      off()
      connected()
      window.removeEventListener('link:share', refresh)
    }
  }, [draftId])

  const subscriptions = useRef(new Map<string, () => void>())
  useLayoutEffect(() => () => {
    for (const stop of subscriptions.current.values()) stop()
    subscriptions.current.clear()
  }, [draftId])

  useLayoutEffect(() => {
    const active = new Set(guests.filter(device => device.connected && shares.includes(device.id) &&
      sessionStorage.getItem(grant + ':' + device.id) === draftId).map(device => device.id))
    const running = subscriptions.current
    for (const [id, stop] of running) {
      if (active.has(id)) continue
      stop()
      running.delete(id)
    }
    for (const id of active) {
      if (!running.has(id)) running.set(id, shareSale(link, draftId, id, setNotice, crypto.getRandomValues(new Uint32Array(1))[0]))
    }
  }, [draftId, guests, shares])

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
    const key = grant + ':' + guest.id
    if (shared) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, draftId)
    window.dispatchEvent(new Event('link:share'))
    dialog.current?.close()
  }

  return { dialog, guests, shares, select, guest, shared, status, inviting, notice, open, close, toggleShare }
}
