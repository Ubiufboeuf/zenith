import { createPortal } from 'preact/compat'
import { Icon } from '../ui/Icon'
import { IconConnection } from '../ui/Icons'
import { useEffect, useState } from 'preact/hooks'
import { link, ticketKey } from '@/models/link'
import { destinations, type LinkDevice, type LinkEvents } from '@/types/linkTypes'

type Kind = LinkEvents['navigation:request']['kind']
const key = (guest: string, kind: Kind) => 'zenith:link:policy:' + guest + ':' + kind

export function policy (guest: string, kind: Kind) {
  return sessionStorage.getItem(key(guest, kind)) ?? (kind === 'sale' || kind === 'navigate' ? 'ask' : 'allow')
}

export const grant = 'zenith:link:sale'

export function openSale (guest: string) {
  if (link.getDevices()[0]?.id !== guest || !link.isHost()) return
  sessionStorage.setItem(grant, guest)
  if (location.pathname.replace(/\/$/, '') === '/sales/new') window.dispatchEvent(new Event('link:share'))
  else location.assign('/sales/new')
}

export function Permissions ({ guest }: { guest: string }) {
  const options = [['navigate', 'Cambiar de página'], ['sale', 'Abrir y compartir venta'], ['scan', 'Agregar artículos y deshacer lecturas'], ['edit', 'Editar precios, cantidades y descuentos'], ['code', 'Añadir códigos al producto abierto'], ['catalog', 'Buscar por código en Productos']] as const
  return <details class='text-sm'>
    <summary class='font-semibold cursor-pointer'>Permisos de este dispositivo</summary>
    {options.map(([kind, label]) => <label key={kind} class='flex flex-col gap-1 mt-3'>
      {label}
      <select class='select w-full' value={policy(guest, kind)} onChange={e => sessionStorage.setItem(key(guest, kind), e.currentTarget.value)}>
        <option value='ask'>Preguntar</option>
        <option value='allow'>Permitir durante esta sesión</option>
        <option value='deny'>Denegar</option>
      </select>
    </label>)}
  </details>
}

export function LinkPresence () {
  const [peer, setPeer] = useState<LinkDevice>()
  const [request, setRequest] = useState<{ kind: Kind, detail: string, answer: (ok: boolean) => void }>()
  const [remember, setRemember] = useState(false)

  useEffect(() => {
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
      const deadline = Date.now() + 25000
      const timer = setTimeout(() => answer(false), 25000)
      function answer (yes: boolean) {
        if (pending !== answer) return
        pending = undefined
        clearTimeout(timer)
        setRequest(undefined)
        const ok = yes && Date.now() < deadline && !document.querySelector('dialog[open]') && link.getDevices()[0]?.id === guest.id
        reply(ok)
        if (ok && kind === 'sale') openSale(guest.id)
        if (ok && kind === 'navigate' && destination) location.assign(destinations[destination].path)
      }
      pending = answer
      if (policy(guest.id, kind) === 'allow' && (kind === 'code' || kind === 'catalog' || ['/link', '/sales/new', '/', '/products', '/sales'].includes(location.pathname))) answer(true)
      else {
        setRemember(false)
        setRequest({ answer, kind, detail })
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

  if (!peer) return null
  if (request) return <aside role='alertdialog' aria-label='Solicitud de Link' class='fixed top-18 right-3 z-50 w-88 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto wrap-anywhere rounded-xl bg-base-100 border border-accent p-5 shadow-lg flex flex-col gap-4'>
    <strong>{peer.name} quiere {request.detail}</strong>
    {request.kind === 'navigate' && <p class='text-sm'>Se abrirá en esta pestaña. En Nuevo producto se podrán recibir códigos y fotos.</p>}
    {request.kind === 'sale' && <p class='text-sm'>Al aceptar, podrá ver y editar los artículos del borrador activo. Si estás en otra página, saldrás de ella.</p>}
    <label class='flex gap-2 items-center text-sm'>
      <input type='checkbox' class='checkbox checkbox-sm' checked={remember} onChange={e => setRemember(e.currentTarget.checked)} />
      Permitir durante esta sesión
    </label>
    <div class='flex gap-2 justify-end'>
      <button class='btn btn-ghost' onClick={() => request.answer(false)}>Rechazar</button>
      <button class='btn btn-accent' onClick={() => {
        if (remember) sessionStorage.setItem(key(peer.id, request.kind), 'allow')
        request.answer(true)
      }}>Aceptar</button>
    </div>
  </aside>
  if (location.pathname.startsWith('/link') || (location.pathname.startsWith('/sales/new') && link.isHost())) return null
  const slot = document.getElementById('header-link')
  const label = 'Link · ' + (peer.connected ? peer.name : 'Reconectando')
  return slot && createPortal(
    <a href='/link' title={label} aria-label={label}
      class={`btn btn-sm btn-soft max-sm:btn-square ${peer.connected ? 'btn-accent' : 'btn-warning'}`}>
      <Icon class='size-4'><IconConnection /></Icon>
      <span class='hidden sm:inline'>{label}</span>
    </a>, slot
  )
}
