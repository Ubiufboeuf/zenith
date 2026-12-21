import { useEffect, useState } from 'preact/hooks'
import { link, ticketKey } from '@/models/link'
import { destinations, type LinkDevice } from '@/types/linkTypes'
import { openSale, policy, setPolicy, type LinkPermissionKind } from '@/lib/link/permissions'
import { requestDuration } from '@/constants/linkConstants'

export function useLinkPresence () {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const [peer, setPeer] = useState<LinkDevice>()
  const [request, setRequest] = useState<{ kind: LinkPermissionKind, detail: string, deadline: number, answer: (ok: boolean, persist?: boolean) => void }>()
  const [remember, setRemember] = useState(false)

  useEffect(() => {
    setSlot(document.getElementById('header-link'))
    let pending: ((ok: boolean) => void) | undefined
    const refresh = () => {
      const other = link.getDevices()[0]
      setPeer(other)
      if (!other?.connected) pending?.(false)
    }
    const off = link.on('session:change', refresh)
    const stop = link.on('navigation:request', ({ kind, detail, destination, reply }) => {
      const guest = link.getDevices()[0]
      if (pending || !guest?.connected || policy(guest.id, kind) === 'deny' || document.querySelector('dialog[open]')) return reply(false)
      const deadline = Date.now() + requestDuration
      const timer = setTimeout(() => answer(false), requestDuration)
      function answer (yes: boolean, persist = false) {
        if (pending !== answer) return
        pending = undefined
        clearTimeout(timer)
        setRequest(undefined)
        const ok = yes && guest.connected && policy(guest.id, kind) !== 'deny' && Date.now() < deadline && !document.querySelector('dialog[open]') && link.getDevices()[0]?.id === guest.id
        if (ok && persist) setPolicy(guest.id, kind, 'allow')
        reply(ok)
        if (ok && kind === 'sale') openSale(guest.id)
        if (ok && kind === 'navigate' && destination) location.assign(destinations[destination].path)
      }
      pending = answer
      if (policy(guest.id, kind) === 'allow') answer(true)
      else {
        setRemember(false)
        setRequest({ answer, kind, detail, deadline })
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
