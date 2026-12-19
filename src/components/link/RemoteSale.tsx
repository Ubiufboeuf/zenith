import { useEffect, useRef, useState } from 'preact/hooks'
import { link } from '@/models/link'
import type { LinkedPreview, LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconScan } from '../ui/Icons'

const examples = [
  ['Precio +10 %', 'aumentar precios un 10%'],
  ['Cantidad ×2', 'duplicar cantidades'],
  ['Descuento 10 %', 'descuento por artículo del 10%'],
  ['Restablecer', 'restablecer precios']
]

function display (value: number, field: LinkedPreview['field'], currency: LinkedSale['currency']) {
  if (field === 'price') return formatCurrency(value, currency)
  return value.toLocaleString('es-UY', { maximumFractionDigits: 8 }) + (field === 'discount' ? ' %' : '')
}

export function RemoteSale () {
  const [sale, setSale] = useState<LinkedSale | null>(null)
  const [preview, setPreview] = useState<LinkedPreview>()
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const lock = useRef(false)
  const latest = useRef<LinkedSale | null>(null)
  const reviewing = useRef(false)
  reviewing.current = !!preview

  function update (next: LinkedSale | null) {
    const previous = latest.current
    if (next && next.draftId === previous?.draftId && next.revision <= previous.revision) return
    latest.current = next
    setSale(next)
    setPreview(undefined)
    setSelected([])
    if (!next || next.paused) setScanning(false)
    if (!lock.current) {
      setMessage('')
      setError(reviewing.current && next && !next.paused ? 'La venta cambió. Volvé a calcular la vista previa.' : '')
    }
  }

  useEffect(() => {
    const off = link.on('sale:update', update)
    void link.request('sale:read', null).then(update).catch(err => {
      if (!latest.current && err instanceof Error) setError(err.message)
    })
    return off
  }, [])

  async function run (operation: 'query' | 'apply' | 'scan' | 'refresh', value = '') {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (operation === 'refresh') {
        update(await link.request('sale:read', null))
        return
      }
      if (!sale || sale.paused || sale !== latest.current) throw new Error('Revisá la venta antes de continuar.')
      const version = { draftId: sale.draftId, revision: sale.revision }
      if (operation === 'query') {
        const result = await link.request('thunder:query', { ...version, query })
        if (sale !== latest.current) throw new Error('La venta cambió. Volvé a calcular.')
        setPreview(result)
        setSelected(sale.items.filter(item => item.enabled).map(item => item.id))
        return
      }
      if (operation === 'scan') {
        setMessage(await link.request('product:scan', { ...version, code: value }))
        setCode('')
      } else if (preview) {
        setMessage(await link.request('thunder:apply', { ...version, planId: preview.planId, ids: selected }))
      }
      setPreview(undefined)
      update(await link.request('sale:read', null))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción.')
      setPreview(undefined)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function edit (value: string) {
    setQuery(value)
    setPreview(undefined)
    setError('')
    setMessage('')
  }

  if (!sale) return <div class='flex flex-col gap-3'>
    <h2 class='font-semibold'>Dispositivos vinculados</h2>
    <p class='text-sm' role='status'>{error || 'Esperando que el anfitrión abra una venta vinculada.'}</p>
    <Button size='sm' disabled={busy} onClick={() => run('refresh')}>Actualizar</Button>
  </div>

  const rows = new Map(preview?.rows.map(row => [row.id, row]))
  const chosen = preview?.rows.filter(row => selected.includes(row.id)) ?? []
  const changes = chosen.filter(row => row.next !== row.previous).length
  const invalid = chosen.some(row => row.error || row.next === undefined)
  const field = preview?.field
  return <div class='flex flex-col gap-4 min-w-0'>
    <div class='flex items-center justify-between gap-2'>
      <div>
        <h2 class='font-semibold'>Venta vinculada</h2>
        <span class='text-xs text-base-content/65'>{sale.items.length} artículos · {sale.currency}</span>
      </div>
      <strong class='text-xl tabular-nums'>{formatCurrency(sale.total, sale.currency)}</strong>
    </div>
    {!sale.items.length && <p class='text-sm text-base-content/70'>Agregá el primer artículo para usar Thunder.</p>}
    {sale.paused && <p class='text-warning text-sm' role='status'>El anfitrión está cobrando. Edición pausada.</p>}
    <fieldset class='min-w-0 flex flex-col gap-3' disabled={busy || sale.paused}>
      <form class='flex gap-2' onSubmit={event => { event.preventDefault(); void run('scan', code.trim()) }}>
        <input class='input w-full min-w-0' aria-label='Código de producto' placeholder='Código de producto' value={code} maxLength={128} onInput={e => setCode(e.currentTarget.value)} />
        {code.trim() ? <button class='btn btn-soft btn-accent'>Agregar</button> :
          <button type='button' class='btn btn-soft btn-accent' onClick={() => setScanning(true)}>
            <Icon class='size-5'><IconScan /></Icon>Escanear
          </button>}
      </form>
      {sale.items.length > 0 && <>
        <form class='flex flex-col gap-2 border-t border-base-content/15 pt-3' onSubmit={event => { event.preventDefault(); if (query.trim()) void run('query') }}>
          <label class='font-semibold text-sm' htmlFor='remote-command'>Thunder</label>
          <input id='remote-command' class='input w-full' value={query} maxLength={250} placeholder='venta = compra * 1.22 * 1.3' onInput={e => edit(e.currentTarget.value)} />
          <div class='grid grid-cols-2 gap-1'>
            {examples.map(([title, text]) => <button type='button' key={title} class='btn btn-sm btn-soft' onClick={() => edit(text)}>{title}</button>)}
          </div>
          {!preview && <button class='btn btn-accent btn-soft' disabled={!query.trim()}>Vista previa</button>}
        </form>
        {preview && <div class='flex gap-2 items-center text-sm'>
          <strong class='mr-auto'>{field === 'price' ? 'Precio unitario' : field === 'quantity' ? 'Cantidad' : 'Descuento'}</strong>
          <Button size='xs' onClick={() => setSelected(sale.items.filter(item => item.enabled).map(item => item.id))}>Todos</Button>
          <Button size='xs' onClick={() => setSelected([])}>Ninguno</Button>
        </div>}
        <div class='divide-y divide-base-content/15 max-h-[38dvh] overflow-y-auto'>
          {sale.items.map(item => {
            const row = rows.get(item.id)
            return <label key={item.id} class='flex items-center gap-3 py-2 text-sm'>
              {row && <input type='checkbox' class='checkbox checkbox-accent checkbox-sm' disabled={!item.enabled}
                checked={selected.includes(item.id)} onChange={e => setSelected(e.currentTarget.checked
                  ? [...selected, item.id] : selected.filter(id => id !== item.id))} />}
              <div class='flex-1 min-w-0'>
                <strong class='block wrap-anywhere'>{item.title}</strong>
                {!item.enabled && <small>Deshabilitado</small>}
                {row && field ? <div class='tabular-nums'>
                  {display(row.previous, field, item.currency)} → <strong class='text-accent'>{row.next === undefined ? '—' : display(row.next, field, item.currency)}</strong>
                  {row.error && <small class='block text-error'>{row.error}</small>}
                  {field === 'price' && row.next === 0 && <small class='block text-warning'>El precio quedará en cero</small>}
                </div> : <div class='text-base-content/70'>{item.quantity} × {formatCurrency(item.price, item.currency)}{item.discount ? ' · −' + item.discount + ' %' : ''}</div>}
              </div>
            </label>
          })}
        </div>
        {preview && <div class='flex gap-2'>
          <Button fill='ghost' onClick={() => setPreview(undefined)}>Cancelar</Button>
          <Button color='accent' class='flex-1' disabled={invalid || !changes} onClick={() => run('apply')}>Aplicar ({changes})</Button>
        </div>}
      </>}
    </fieldset>
    {scanning && <BarcodeScanner onScan={value => { setScanning(false); void run('scan', value) }} onClose={() => setScanning(false)} />}
    {busy && <p role='status' class='text-sm'>Esperando al anfitrión…</p>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    {message && <p role='status' class='text-sm text-accent'>{message}</p>}
    <button class='btn btn-ghost btn-xs self-start' disabled={busy} onClick={() => run('refresh')}>Actualizar venta</button>
  </div>
}
