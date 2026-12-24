import type { LinkPresenceController } from '@/hooks/link/useLinkPresence'
import { RequestTime } from './RequestTime'

export function LinkRequest ({ controller }: { controller: LinkPresenceController }) {
  const { request, peer, remember, setRemember } = controller
  if (!request || !peer) return null

  return <aside role='alertdialog' aria-label='Solicitud de Link' class='fixed top-18 right-3 z-50 w-88 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto wrap-anywhere rounded-xl bg-base-100 border border-accent p-5 shadow-lg flex flex-col gap-4'>
    <RequestTime deadline={request.deadline} />
    <strong>{request.name} quiere {request.detail}</strong>
    {request.kind === 'navigate' && <p class='text-sm'>Se abrirá en esta pestaña. En Nuevo producto se podrán recibir códigos y fotos.</p>}
    {request.kind === 'sale' && <p class='text-sm'>Al aceptar, podrá ver y editar los artículos del borrador activo. Si estás en otra página, saldrás de ella.</p>}
    <label class='flex gap-2 items-center text-sm'>
      <input type='checkbox' class='checkbox checkbox-sm' checked={remember} onChange={e => setRemember(e.currentTarget.checked)} />
      Permitir durante esta sesión
    </label>
    <div class='flex gap-2 justify-end'>
      <button class='btn btn-ghost' onClick={() => request.answer(false)}>Rechazar</button>
      <button class='btn btn-accent' onClick={() => request.answer(true, remember)}>Aceptar</button>
    </div>
  </aside>
}
