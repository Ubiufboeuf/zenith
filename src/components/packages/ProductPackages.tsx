import { useEffect, useState } from 'preact/hooks'
import { useSettings } from '@/stores/settingsStore'
import { changePresentation, getHistory, refreshPackages, usePackageFeed, usePackages, type Movement, type Presentation } from '@/stores/packagesStore'
import { looseUnits } from '@/lib/products/packages'
import { Icon } from '../ui/Icon'
import { IconBoxes } from '../ui/Icons'

function History ({ id, revision }: { id: string, revision: number }) {
  const [rows, setRows] = useState<Movement[]>([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setFailed(false)
    getHistory(id, controller.signal).then(setRows).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [id, revision])

  if (failed) return <p role='alert'>No se pudo consultar el historial.</p>
  return <ol class='divide-y divide-base-content/10'>
    {rows.map(row => <li key={row.id} class='py-2 flex justify-between gap-2 flex-wrap text-xs'>
      <div>
        <strong>{row.kind === 'configure' ? 'Configuración' : row.kind === 'open' ? 'Apertura manual' : 'Venta'}</strong>
        {row.sold > 0 && <span> · {row.sold} cj descontadas</span>}
        {row.opened > 0 && <span> · {row.opened} cj abiertas</span>}
        <div class='opacity-65'>{new Date(row.createdAt.replace(' ', 'T') + 'Z').toLocaleString('es-UY')}</div>
      </div>
      <span>{row.afterBoxes} cj × {row.size} · {looseUnits(row.stock, row.afterBoxes, row.size)} sueltas</span>
    </li>)}
  </ol>
}

export function ProductPackages ({ id, stock }: { id: string, stock: number }) {
  const enabled = usePackageFeed()
  const { items, status } = usePackages()
  const item = items[id]
  const auto = useSettings(s => s.packageAutoOpen)
  const [form, setForm] = useState<Presentation>()
  const [opening, setOpening] = useState(false)
  const [history, setHistory] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (!enabled) return null
  const current = form ?? item
  const automatic = current?.policy === 'inherit' ? auto : current?.policy === 'auto'
  const loose = current && looseUnits(current.stock, current.boxes, current.size)
  const changed = form && form.revision !== (item?.revision ?? 0)

  function edit (open: boolean) {
    setOpening(open)
    setMessage('')
    setForm(item ?? { productId: id, size: 25, boxes: 0, policy: 'inherit', revision: 0, stock })
  }

  async function submit (element: HTMLFormElement) {
    if (!form || busy || changed) return
    const { size, boxes, policy, revision } = form
    const count = Number(new FormData(element).get('count'))
    setBusy(true)
    setMessage('')
    try {
      await changePresentation(id, revision, opening
        ? { action: 'open', count }
        : { action: 'configure', size, boxes, policy })
      setForm(undefined)
      setMessage(opening ? 'Apertura registrada.' : 'Presentación guardada.')
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof TypeError) ? error.message : 'No se pudo confirmar el cambio. Revisá el inventario.')
    } finally {
      await refreshPackages()
      setBusy(false)
    }
  }

  return <section class='bg-base-100 rounded-2xl border border-base-content/10 p-4 sm:p-6 flex flex-col gap-4 text-sm'>
    <div class='flex items-center gap-2 flex-wrap'>
      <Icon class='size-5'><IconBoxes /></Icon>
      <h2 class='font-semibold text-base flex-1'>Cajas y unidades</h2>
      {!form && status === 'ready' && <button class='btn btn-sm btn-ghost' disabled={busy} onClick={() => edit(false)}>Configurar</button>}
    </div>
    {status === 'loading' && <div class='skeleton h-10' />}
    {status === 'error' && <div>No se pudo actualizar el inventario. <button class='link' onClick={refreshPackages}>Reintentar</button></div>}
    {!current && status === 'ready' && <p class='opacity-70'>Este producto se maneja en unidades. Configurá una presentación para llevar la cuenta de cajas cerradas.</p>}
    {current && <div>
      <div class='grid grid-cols-3 gap-2 tabular-nums'>
        {(['Cerradas', 'Sueltas', 'Total en un'] as const).map((label, i) => {
          const value = [current.boxes, loose, current.stock][i]
          return <div key={label} class='min-w-0 rounded-lg bg-base-200 p-3'>
            <div class='text-xs opacity-70'>{label}</div>
            <strong class={`block text-xl wrap-anywhere ${Number(value) < 0 ? 'text-error' : ''}`}>{value?.toLocaleString('es-UY', { maximumFractionDigits: 10 })}</strong>
          </div>
        })}
      </div>
      <p class='mt-3 text-xs opacity-75'>Caja de {current.size} un · Apertura {automatic ? 'automática' : 'manual'}{current.policy === 'inherit' ? ' según este equipo' : ''}</p>
      {Number(loose) < 0 && <p class='mt-2 text-xs'>El saldo de unidades sueltas es negativo. Podés seguir vendiendo.</p>}
    </div>}
    {form && <form class='flex flex-col gap-3' onSubmit={event => { event.preventDefault(); void submit(event.currentTarget) }}>
      {opening ? <label>Cajas para abrir
        <input class='input w-full mt-1' name='count' type='number' min='1' max={form.boxes} step='1' required defaultValue='1' />
      </label> : <>
        <div class='grid sm:grid-cols-2 gap-3'>
          <label>Unidades por caja
            <input class='input w-full mt-1' type='number' min='2' max='1000000' step='1' required value={form.size || ''}
              onInput={e => setForm({ ...form, size: Number(e.currentTarget.value) })} />
          </label>
          <label>Cajas cerradas
            <input class='input w-full mt-1' type='number' min='0' max='1000000000' step='1' required value={form.boxes}
              onInput={e => setForm({ ...form, boxes: Number(e.currentTarget.value) })} />
          </label>
        </div>
        <label>Apertura al vender
          <select class='select w-full mt-1' value={form.policy} onChange={e => setForm({ ...form, policy: e.currentTarget.value as Presentation['policy'] })}>
            <option value='inherit'>Según el equipo</option>
            <option value='auto'>Automática</option>
            <option value='manual'>Manual</option>
          </select>
        </label>
      </>}
      <p class='text-xs opacity-75'>El total de {form.stock} unidades se mantiene. Solo cambia cuántas quedan dentro de cajas.</p>
      {changed && <p role='alert'>El inventario cambió. <button type='button' class='link' onClick={() => edit(false)}>Cargar datos actuales</button></p>}
      <div class='flex gap-2 justify-end'>
        <button type='button' class='btn btn-sm btn-ghost' disabled={busy} onClick={() => { setForm(undefined); setMessage('') }}>Cancelar</button>
        <button class='btn btn-sm btn-primary' disabled={busy || changed || status !== 'ready'}>{busy ? 'Guardando…' : opening ? 'Confirmar apertura' : 'Guardar'}</button>
      </div>
    </form>}
    {!form && item && <div class='flex items-center justify-between gap-2 flex-wrap'>
      <button class='btn btn-sm btn-outline' disabled={busy || !item.boxes || status !== 'ready'} onClick={() => edit(true)}>Abrir cajas</button>
      <button class='btn btn-sm btn-ghost' aria-expanded={history} onClick={() => setHistory(!history)}>{history ? 'Ocultar movimientos' : 'Últimos movimientos'}</button>
    </div>}
    {message && <p role='status'>{message}</p>}
    {history && item && <History id={id} revision={item.revision} />}
  </section>
}
