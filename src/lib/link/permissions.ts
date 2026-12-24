import { link } from '@/models/link'
import type { LinkEvents } from '@/types/linkTypes'

export type LinkPermissionKind = LinkEvents['navigation:request']['kind']
const key = (guest: string, kind: LinkPermissionKind) => 'zenith:link:policy:' + guest + ':' + kind

export function policy (guest: string, kind: LinkPermissionKind) {
  return sessionStorage.getItem(key(guest, kind)) ?? (kind === 'sale' || kind === 'navigate' ? 'ask' : 'allow')
}

export const grant = 'zenith:link:sale'

export function openSale (guest: string) {
  if (!link.getDeviceById(guest)?.connected || !link.isHost()) return
  sessionStorage.setItem(grant, guest)
  if (location.pathname.replace(/\/$/, '') === '/sales/new') window.dispatchEvent(new Event('link:share'))
  else location.assign('/sales/new')
}

export function setPolicy (guest: string, kind: LinkPermissionKind, value: string) {
  sessionStorage.setItem(key(guest, kind), value)
}
