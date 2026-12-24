import { useEffect, useState } from 'preact/hooks'
import { link, ticketKey } from '@/models/link'
import { destinations, type LinkDevice } from '@/types/linkTypes'
import { openSale, policy, setPolicy, type LinkPermissionKind } from '@/lib/link/permissions'
import { requestDuration } from '@/constants/linkConstants'

export function useLinkPresence () {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const [peer, setPeer] = useState<LinkDevice>()
  const [request, setRequest] = useState<{ name: string, kind: LinkPermissionKind, detail: string, deadline: number, answer: (ok: boolean, persist?: boolean) => void }>()
  const [remember, setRemember] = useState(false)

  useEffect(() => {
    setSlot(document.getElementById('header-link'))
    let pending: ((ok: boolean) => void) | undefined
    let sender = ''
    const refresh = () => {
      const other = link.getDevices().find(device => device.connected) ?? link.getDevices().at(0)
      setPeer(other)
      if (!link.getDeviceById(sender)?.connected) pending?.(false)
    }
    const off = link.on('session:change', refresh)
    const stop = link.on('navigation:request', ({ guestId, kind, detail, destination, reply }) => {
      const guest = link.getDeviceById(guestId)
      if (pending || !guest?.connected || policy(guestId, kind) === 'deny' || document.querySelector('dialog[open]')) return reply(false)
      const deadline = Date.now() + requestDuration
      const timer = setTimeout(() => answer(false), requestDuration)
      function answer (yes: boolean, persist = false) {
        if (pending !== answer) return
        pending = undefined
        clearTimeout(timer)
        setRequest(undefined)
        const ok = yes && policy(guestId, kind) !== 'deny' && Date.now() < deadline && !document.querySelector('dialog[open]') && !!link.getDeviceById(guestId)?.connected
        if (ok && persist) setPolicy(guestId, kind, 'allow')
        reply(ok)
        if (ok && kind === 'sale') openSale(guestId)
        if (ok && kind === 'navigate' && destination) location.assign(destinations[destination].path)
      }
      sender = guestId
      pending = answer
      if (policy(guestId, kind) === 'allow') answer(true)
      else {
        setRemember(false)
        setRequest({ name: guest.name, answer, kind, detail, deadline })
      }
    })
    refresh()
    if (sessionStorage.getItem(ticketKey)) link.connect()
    const restore = (e: PageTransitionEvent) => { if (e.persisted && sessionStorage.getItem(ticketKey)) location.reload() }
    const hide = () => { pending?.(false); link.disconnect() }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', restore)
    return () => {
      off()
      stop()
      pending?.(false)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', restore)
    }
  }, [])

  return { slot, peer, request, remember, setRemember }
}

export type LinkPresenceController = ReturnType<typeof useLinkPresence>
