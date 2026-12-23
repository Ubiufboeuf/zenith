import { useEffect, useState } from 'preact/hooks'
import { useSettings } from '@/stores/settingsStore'
import { changePresentation, getHistory, refreshPackages, usePackageFeed, usePackages, type Movement, type Presentation } from '@/stores/packagesStore'
import { getProducts } from '@/lib/api'
import type { ProductWithCodes } from '@/types/products/productTypes'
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
        <strong>{row.kind === 'migration' ? 'Separación inicial' : row.kind === 'configure' ? 'Configuración' : row.kind === 'open' ? 'Apertura manual' : 'Venta'}</strong>
        {row.sold > 0 && <span> · {row.sold} cj descontadas</span>}
        {row.opened > 0 && <span> · {row.opened} cj abiertas</span>}
        <div class='opacity-65'>{new Date(row.createdAt.replace(' ', 'T') + 'Z').toLocaleString('es-UY')}</div>
      </div>
      <span>{row.afterBoxes} cj × {row.size} · {row.stock} sueltas</span>
    </li>)}
  </ol>
}

export function ProductPackages ({ id }: { id: string, stock: number }) {
  const enabled = usePackageFeed()
  const item = usePackages(s => s.items[id])
  const status = usePackages(s => s.status)
  const auto = useSettings(s => s.packageAutoOpen)
  const [form, setForm] = useState<{ boxId: string, size: number, policy: Presentation['policy'], revision: number }>()
  const [products, setProducts] = useState<ProductWithCodes[]>()
  const [query, setQuery] = useState('')
  const [count, setCount] = useState(1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState(false)
  const editing = !!form

  useEffect(() => {
    if (!editing) return
    const controller = new AbortController()
    getProducts(controller.signal).then(rows => {
      if (!controller.signal.aborted) setProducts(rows ?? [])
    }).catch(() => {
      if (!controller.signal.aborted) setMessage('No se pudo cargar el catálogo.')
    })
    return () => controller.abort()
  }, [editing])

  if (!enabled) return null
  const box = item?.boxId === id
  const automatic = item?.policy === 'inherit' ? auto : item?.policy === 'auto'
  const term = query.trim().toLowerCase()
  const candidates = products?.filter(p => p.id !== id && (p.title.toLowerCase().includes(term) ||
    p.codes.some(c => c?.code.toLowerCase().includes(term)) || p.id === term)).slice(0, 12)
  const selected = products?.find(p => p.id === form?.boxId)

  async function save (data: object, revision: number) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await changePresentation(item?.productId ?? id, revision, data)
      setForm(undefined)
      setCount(1)
      setMessage('Cambio registrado.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Revisá el inventario antes de repetir el cambio.')
    } finally {
      await refreshPackages()
      setBusy(false)
    }
  }

  return <section class='bg-base-100 rounded-2xl border border-base-content/10 p-4 sm:p-6 flex flex-col gap-4 text-sm'>
    <div class='flex items-center gap-2'>
      <Icon class='size-5'><IconBoxes /></Icon>
      <h2 class='font-semibold text-base flex-1'>Cajas y unidades</h2>
      {!box && !form && status === 'ready' && <button class='btn btn-sm btn-ghost' disabled={busy} onClick={() => {
        setQuery('')
        setMessage('')
        setForm({ boxId: item?.boxId ?? '', revision: item?.revision ?? 0, size: item?.size ?? 25, policy: item?.policy ?? 'inherit' })
      }}>{item ? 'Configurar' : 'Vincular caja'}</button>}
    </div>
    {status === 'error' && <button class='link' onClick={refreshPackages}>Reintentar carga de cajas</button>}
    {!item && !form && status === 'ready' && <p>Para vender por caja, vinculá otro producto del catálogo. <a class='link' href='/products/new'>Crear producto</a></p>}
    {item && !form && <>
      <a class='link link-hover font-semibold' href={'/products/' + (box ? item.productId : item.boxId)}>
        {box ? item.unitTitle : item.boxTitle} ↗
      </a>
      <div class='grid grid-cols-2 gap-3'>
        <div class='rounded-lg bg-base-200 p-3'>Cajas de {item.size}<strong class='block text-xl'>{item.boxes}</strong></div>
        <div class='rounded-lg bg-base-200 p-3'>Unidades sueltas<strong class='block text-xl'>{item.stock}</strong></div>
      </div>
      <p>Apertura {automatic ? 'automática' : 'manual'}{item.policy === 'inherit' && ' según este equipo'}</p>
      {item.boxes >= 1 && <form class='flex items-end flex-wrap gap-2' onSubmit={e => {
        e.preventDefault()
        void save({ action: 'open', count }, item.revision)
      }}>
        <label>Cajas para abrir<input class='input input-sm block w-24 mt-1' type='number' required min='1' max={Math.floor(item.boxes)} step='1' value={count || ''} onInput={e => setCount(Number(e.currentTarget.value))} /></label>
        <button class='btn btn-sm btn-outline' disabled={busy || status !== 'ready'}>Abrir y sumar {count * item.size} un</button>
      </form>}
      <button class='btn btn-sm btn-ghost self-start' onClick={() => setHistory(!history)}>{history ? 'Ocultar movimientos' : 'Últimos movimientos'}</button>
      {history && <History id={item.productId} revision={item.revision} />}
    </>}
    {form && <form class='flex flex-col gap-3' onSubmit={e => {
      e.preventDefault()
      if (selected) void save({ ...form, action: 'configure' }, form.revision)
    }}>
      <label>Producto que representa la caja
        <input class='input w-full mt-1' placeholder='Buscar por nombre o código' value={query} onInput={e => setQuery(e.currentTarget.value)} />
      </label>
      <div class='max-h-44 overflow-auto'>
        {candidates?.map(p => <button key={p.id} type='button' class='btn btn-ghost w-full h-auto py-2 justify-start text-left aria-pressed:bg-base-200'
          aria-pressed={p.id === form.boxId} onClick={() => setForm({ ...form, boxId: p.id })}>
          {p.title} · {p.codes.find(c => c?.isMain)?.code}
        </button>)}
        {candidates?.length === 0 && <p>Sin coincidencias</p>}
      </div>
      {selected && <strong>Caja seleccionada · {selected.title}</strong>}
      <label>Unidades por caja<input class='input w-full mt-1' type='number' min='2' max='1000000' required value={form.size || ''} onInput={e => setForm({ ...form, size: Number(e.currentTarget.value) })} /></label>
      <label>Apertura al vender unidades<select class='select w-full mt-1' value={form.policy} onChange={e => setForm({ ...form, policy: e.currentTarget.value as Presentation['policy'] })}>
        <option value='inherit'>Según el equipo</option><option value='auto'>Automática</option><option value='manual'>Manual</option>
      </select></label>
      <p class='text-xs'>La vinculación conserva los precios y las existencias de ambos artículos.</p>
      <div class='flex justify-end gap-2'>
        <button type='button' class='btn btn-sm btn-ghost' disabled={busy} onClick={() => setForm(undefined)}>Cancelar</button>
        <button class='btn btn-sm btn-primary' disabled={busy || !selected || status !== 'ready'}>Guardar</button>
      </div>
    </form>}
    {message && <p role='status'>{message}</p>}
  </section>
}
