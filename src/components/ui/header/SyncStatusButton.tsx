import { useEffect, useRef, useState } from 'preact/hooks'
import { StatusBadge } from '../badges/StatusBadge'
import { sync } from '@/lib/sync'
import { syncRealtime } from '@/lib/sync/realtime'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'
import { subscribeToSaleDraftEvents } from '@/lib/sales/saleDraftChannel'

export function SyncStatusButton () {
  const [states, setStates] = useState(sync.state)
  const [transport, setTransport] = useState(syncRealtime.state)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const unsubscribe = sync.subscribe(() => setStates(sync.state()))
    const unsubscribeTransport = syncRealtime.subscribe(() => setTransport(syncRealtime.state()))
    const stop = syncRealtime.start()
    const catalog = subscribeToProductCatalogChanges(() => syncRealtime.confirmedChange(['products']))
    const sales = subscribeToSaleDraftEvents(event => {
      if (event.type === 'completed') syncRealtime.confirmedChange(['products', 'sales'])
    })
    return () => {
      unsubscribe()
      unsubscribeTransport()
      catalog()
      sales()
      stop()
    }
  }, [])

  const values = Object.values(states)
  const stale = values.some(state => state.status === 'stale')
  const unavailable = values.some(state => state.status === 'unavailable')
  const busy = values.some(state => state.status === 'syncing' || state.status === 'idle')
  const ready = values.every(state => state.status === 'ready')
  const label = stale || transport === 'offline' && values.some(state => state.updatedAt !== null)
    ? 'Copia local' : unavailable ? 'Sync limitado' : busy ? 'Sincronizando'
      : transport === 'live' ? 'En vivo' : transport === 'fallback' ? 'Sync periódico' : 'Conectando'
  const status = stale || unavailable || transport === 'offline' ? 'warning' : ready && transport === 'live' ? 'success' : 'info'
  const transportLabels = { connecting: 'Conectando', live: 'Tiempo real', fallback: 'Actualización periódica', offline: 'Sin conexión' }
  const details = [
    'Zenith Sync',
    transportLabels[transport],
    ...Object.entries(states).map(([resource, state]) => {
      const name = resource === 'products' ? 'Productos' : 'Ventas'
      const time = state.updatedAt ? new Date(state.updatedAt).toLocaleString() : 'sin copia completa'
      return name + ' · ' + time
    }),
    'Pulsa para ver el estado de Sync'
  ].join('\n')

  const statusLabels = {
    idle: 'Pendiente', syncing: 'Actualizando', ready: 'Al día',
    stale: 'Copia local disponible', unavailable: 'No disponible'
  }

  return (
    <>
      <button
        type='button'
        aria-label={label + '. ' + details}
        title={details}
        onClick={() => dialog.current?.showModal()}
        class='cursor-pointer w-14 sm:w-32 shrink-0 text-center'
      >
        <span class='hidden sm:inline'><StatusBadge status={status}>{label}</StatusBadge></span>
        <span class='sm:hidden'><StatusBadge status={status}>{label === 'Copia local' ? 'Local' : 'Sync'}</StatusBadge></span>
      </button>
      <dialog ref={dialog} class='modal' aria-label='Zenith Sync'>
        <div class='modal-box max-w-md'>
          <div class='flex items-center justify-between gap-3 mb-4'>
            <div><h2 class='font-semibold text-lg'>Zenith Sync</h2><p class='text-xs opacity-70'>{transportLabels[transport]}</p></div>
            <button type='button' class='btn btn-ghost btn-sm' onClick={() => dialog.current?.close()}>Cerrar</button>
          </div>
          <div class='divide-y divide-base-content/10'>
            {Object.entries(states).map(([resource, state]) => (
              <section key={resource} class='py-3 space-y-1'>
                <div class='flex justify-between gap-2'>
                  <span class='font-medium'>{resource === 'products' ? 'Productos' : 'Ventas'}</span>
                  <span class='text-sm'>{statusLabels[state.status]}</span>
                </div>
                <div class='text-sm opacity-70 flex flex-wrap gap-x-3'>
                  <span>{state.count === undefined ? '—' : state.count.toLocaleString()} registros locales</span>
                  <span>Última actualización: {state.updatedAt ? new Date(state.updatedAt).toLocaleString() : 'pendiente'}</span>
                </div>
                {state.reason && state.status !== 'syncing' && <p class='text-xs text-warning'>{state.reason}</p>}
              </section>
            ))}
          </div>
          <p class='text-sm opacity-70 mt-3'>Los datos locales pueden estar desactualizados. El registro de ventas y productos requiere confirmación de Aegis.</p>
          <div class='modal-action'>
            <button type='button' class='btn btn-primary' disabled={busy || transport === 'offline'} onClick={() => void syncRealtime.refresh(true)}>Sincronizar ahora</button>
          </div>
        </div>
        <form method='dialog' class='modal-backdrop'><button aria-label='Cerrar'>Cerrar</button></form>
      </dialog>
    </>
  )
}
