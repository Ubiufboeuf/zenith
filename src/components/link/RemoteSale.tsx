import { ScanChoice } from '../sales/new/ScanChoice'
import type { ScanMatch } from '@/lib/sales/scanMatches'
import { CodeDestination, type Destination } from '../products/new/CodeDestination'
import { SaleMirror } from './SaleMirror'
import { PhotoSender } from './PhotoSender'
import { ProductPicker } from './ProductPicker'
import { useEffect, useRef, useState } from 'preact/hooks'
import { link } from '@/models/link'
import { destinations, type LinkDestination, type LinkedPreview, type LinkedSale } from '@/types/linkTypes'
import { formatCurrency } from '@/utils/currencies'
import { BarcodeScanner } from '../ui/BarcodeScanner'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { IconScan, IconCart, IconBoxes, IconTable, IconPlus, IconList } from '../ui/Icons'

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

type Mode = 'hub' | 'assistant' | 'mirror' | 'products'

function beep () {
  navigator.vibrate?.(70)
  try {
    const audio = new AudioContext()
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    gain.gain.value = 0.06
    oscillator.frequency.value = 950
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(audio.currentTime + 0.09)
    oscillator.onended = () => { void audio.close() }
  } catch { /* La confirmación visual sigue disponible. */ }
}

function ProductScanner ({ editor }: { editor?: string }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [paused, setPaused] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)

  const [pendingCode, setPendingCode] = useState('')
  async function scan (code: string, target?: Destination) {
    if (editor && !target) {
      if (!pendingCode && !lock.current && !paused) setPendingCode(code)
      return
    }
    if (lock.current || paused) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      setMessage(editor
        ? await link.request('product:code', { editor, code, target: target! })
        : await link.request('catalog:scan', { code }))
      setInput('')
      if (open) beep()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar el código.')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const feedback = <span role='status' class={error ? 'text-error wrap-anywhere' : 'text-accent wrap-anywhere'}>
    {busy ? 'Confirmando…' : error || message}
  </span>
  const choice = pendingCode && <CodeDestination code={pendingCode} cancel={() => setPendingCode('')} choose={target => {
    setPendingCode('')
    void scan(pendingCode, target)
  }} />
  if (!open) return <>
    {choice}
    <Button color='accent' fill='soft' onClick={() => { setOpen(true); setPaused(false) }}>
      <Icon class='size-5'><IconScan /></Icon>{editor ? 'Escanear código' : 'Escáner / Lens'}
    </Button>
    <form class='hidden sm:flex gap-2' onSubmit={e => { e.preventDefault(); if (input.trim()) void scan(input.trim()) }}>
      <input class='input flex-1 min-w-0' aria-label='Código de producto' placeholder='Código de producto' value={input}
        maxLength={128} readOnly={busy} onInput={e => setInput(e.currentTarget.value)} />
      <button class='btn btn-soft' disabled={!input.trim() || busy}>{editor ? 'Añadir' : 'Buscar'}</button>
    </form>
    {(busy || error || message) && feedback}
  </>

  return <>{choice}<BarcodeScanner continuous lens={editor ? undefined : { onAdd: code => { void scan(code) }, label: 'Buscar' }} blocked={paused || busy || !!pendingCode} onScan={scan} onClose={() => { setPaused(false); setOpen(false) }}>
    <div class='flex flex-col gap-3'>
      {busy || error || message ? feedback : <span>{editor ? 'Nuevo producto' : 'Buscar en Productos'}</span>}
      <Button size='sm' onClick={() => setPaused(!paused)}>{paused ? 'Continuar' : 'Pausar'}</Button>
    </div>
  </BarcodeScanner></>
}

export function RemoteSale ({ disconnect }: { disconnect: import('preact').ComponentChildren }) {
  const host = link.getHost()
  const [mode, setMode] = useState<Mode>('hub')
  const [asking, setAsking] = useState(false)
  const [openingSale, setOpeningSale] = useState(false)
  const [last, setLast] = useState<{ code: string, productId?: string }>()
  const [pending, setPending] = useState<{ code: string, matches: ScanMatch[] }>()
  const [count, setCount] = useState(0)
  const [paused, setPaused] = useState(false)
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
    if (next && next.draftId === previous?.draftId && next.revision === previous.revision) return
    setPending(undefined)
    latest.current = next
    setSale(next)
    if (!next) {
      setMode('hub')
      setLast(undefined)
      setCount(0)
    }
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
    const restore = () => {
      if (!link.getHost()?.connected || link.getHost()?.context !== 'sale') update(null)
      else void link.request('sale:read', null).then(update).catch(() => {})
    }
    restore()
    const unsubscribe = link.on('session:change', restore)
    return () => { off(); unsubscribe() }
  }, [])

  function enter (target: Mode | 'scanner') {
    setMessage('')
    setError('')
    setPreview(undefined)
    if (target === 'scanner') {
      setPaused(false)
      setScanning(true)
    } else setMode(target)
  }

  useEffect(() => {
    if (!openingSale) return
    if (sale) {
      setOpeningSale(false)
      enter('assistant')
      return
    }
    const timer = setTimeout(() => setOpeningSale(false), 35000)
    return () => clearTimeout(timer)
  }, [sale, openingSale])

  async function navigate (target: LinkDestination) {
    if (target === 'sale' && sale) return enter('assistant')
    setAsking(true)
    setError('')
    setOpeningSale(target === 'sale')
    const ok = await link.navigate(target)
    if (!ok && !(target === 'sale' && latest.current)) {
      setOpeningSale(false)
      setError('Solicitud rechazada o vencida.')
    }
    setAsking(false)
  }

  async function run (operation: 'undo' | 'query' | 'apply' | 'scan' | 'refresh', value = '', productId?: string) {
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
      if (operation === 'undo') {
        setMessage(await link.request('product:undo', version))
        setLast(undefined)
        setCount(n => Math.max(0, n - 1))
      } else if (operation === 'scan') {
        const result = await link.request('product:scan', { ...version, code: value, productId })
        if (typeof result !== 'string') {
          if (sale !== latest.current) throw new Error('La venta cambió. Volvé a escanear.')
          setPending({ code: value, matches: result.matches })
          return
        }
        setMessage(result)
        setLast({ code: value, productId })
        if (scanning) {
          setCount(n => n + 1)
          beep()
        }
        setCode('')
      } else if (preview) {
        setMessage(await link.request('thunder:apply', { ...version, planId: preview.planId, ids: selected }))
      }
      setPreview(undefined)
      update(await link.request('sale:read', null))
    } catch (err) {
      if (operation === 'scan') setLast(undefined)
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

  const choice = pending && <ScanChoice {...pending} cancel={() => setPending(undefined)} choose={id => {
    setPending(undefined)
    void run('scan', pending.code, id)
  }} />

  if (scanning && sale && !sale.paused) return <>{choice}<BarcodeScanner continuous lens={{ onAdd: (code, id) => { void run('scan', code, id) } }} blocked={busy || paused || !!pending}
    onScan={value => { if (!paused) void run('scan', value) }} onClose={() => setScanning(false)}>
    <div class='flex flex-col gap-3'>
      <div class='flex justify-between items-center'><span>{count} {count === 1 ? 'lectura' : 'lecturas'}</span><strong>{formatCurrency(sale.total, sale.currency)}</strong></div>
      <strong class={error ? 'text-error' : 'text-accent'}>{paused ? 'En pausa' : busy ? 'Confirmando…' : error || message || ' '}</strong>
      <div class='flex flex-wrap justify-center gap-2'>
        <Button size='sm' onClick={() => setPaused(!paused)}>{paused ? 'Continuar' : 'Pausar'}</Button>
        <Button size='sm' disabled={!last || busy || paused} onClick={() => last && run('scan', last.code, last.productId)}>+1</Button>
        <Button size='sm' disabled={!sale.undo || busy} onClick={() => run('undo')}>Deshacer</Button>
      </div>
    </div>
  </BarcodeScanner></>

  if (mode === 'mirror' && sale) return <SaleMirror sale={sale} close={() => enter('hub')} />

  if (!sale || mode === 'hub') {
    const routes = [['sale', IconCart], ['product', IconPlus], ['sales', IconList], ['products', IconBoxes]] as const
    const actions = [['scanner', 'Escáner / Lens', IconScan], ['products', 'Agregar productos', IconBoxes], ['mirror', 'Modo espejo', IconTable]] as const
    const editor = host?.context === 'product' ? host.editor : undefined
    const catalog = host?.context === 'products'
    const canSendPhoto = editor || host?.context === 'camera'
    const hasActions = host?.connected && (sale || canSendPhoto || catalog)
    return <div class='link-hub grid grid-cols-1 gap-3 sm:gap-5 sm:has-[.link-actions]:grid-cols-2'>
      {hasActions && <div class='link-actions flex flex-col gap-2 min-w-0'>
        {(editor || catalog) && <ProductScanner key={editor ?? 'catalog'} editor={editor} />}
        {canSendPhoto && <PhotoSender />}
        {sale?.paused && <span class='text-sm text-warning'>Cobro en curso · Solo lectura</span>}
        {sale && actions.map(([target, label, Glyph]) => <Button key={target} fill='soft'
          disabled={asking || (sale.paused && target !== 'mirror')} onClick={() => enter(target)}>
          <Icon class='size-5'><Glyph /></Icon>{label}
        </Button>)}
      </div>}
      <nav aria-label='Navegación del anfitrión' class={`grid gap-1 content-start ${hasActions
        ? 'border-base-content/15 border-t pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4' : 'sm:grid-cols-2'}`}>
        {routes.map(([target, Glyph]) => <button key={target}
          class='btn btn-ghost justify-start gap-3' disabled={asking || !host?.connected || (target !== 'sale' && target === host?.context)}
          onClick={() => navigate(target)}>
          <Icon class='size-5 opacity-70'><Glyph /></Icon>
          <span class='flex-1 text-left'>{destinations[target].label}</span>
          {target === host?.context ? <span class='size-2 rounded-full bg-success' /> : <span class='opacity-60'>→</span>}
        </button>)}
      </nav>
      <div class='col-span-full grid'>{disconnect}</div>
      {asking && <p role='status' class='col-span-full text-sm'>Esperando autorización…</p>}
      {error && <p role='alert' class='col-span-full text-sm text-error'>{error}</p>}
    </div>
  }

  const rows = new Map(preview?.rows.map(row => [row.id, row]))
  const chosen = preview?.rows.filter(row => selected.includes(row.id)) ?? []
  const changes = chosen.filter(row => row.next !== row.previous).length
  const invalid = chosen.some(row => row.error || row.next === undefined)
  const field = preview?.field
  const back = <button class='btn btn-sm btn-ghost self-start' onClick={() => enter(mode === 'products' ? 'assistant' : 'hub')}>← Volver</button>
  if (mode === 'products') return <>
    {choice}
    <div class='flex items-center gap-3'>
      {back}
      <span role='status' class={`text-sm truncate ${error || sale.paused ? 'text-warning' : 'text-accent'}`}>
        {sale.paused ? 'Cobro en curso' : busy ? 'Agregando…' : error || message}
      </span>
    </div>
    <ProductPicker add={(value, id) => run('scan', value, id)} disabled={busy || sale.paused} />
  </>

  return <div class='link-assistant flex flex-col gap-4 min-w-0'>
    {choice}
    <div class='flex items-center justify-between gap-2'>
      {back}
      <strong class='text-xl tabular-nums'>{formatCurrency(sale.total, sale.currency)}</strong>
    </div>
    {sale.paused && <p class='text-warning text-sm' role='status'>El anfitrión está cobrando. Edición pausada.</p>}
    <fieldset class='min-w-0 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(20rem,2fr)_3fr]' disabled={busy || sale.paused}>
      <div class='min-w-0 flex flex-col gap-3'>
        <Button fill='soft' onClick={() => enter('products')}>
          <Icon class='size-5'><IconBoxes /></Icon>Agregar productos
        </Button>
        <form class='flex gap-2' onSubmit={event => { event.preventDefault(); if (code.trim()) void run('scan', code.trim()) }}>
          <input class='input w-full min-w-0' aria-label='Código de producto' placeholder='Código de producto' value={code} maxLength={128} onInput={e => setCode(e.currentTarget.value)} />
          {code.trim() ? <button class='btn btn-soft btn-accent'>Agregar</button> :
            <button type='button' class='btn btn-soft btn-accent' onClick={() => enter('scanner')}>
              <Icon class='size-5'><IconScan /></Icon>Escanear
            </button>}
        </form>
        {sale.items.length > 0 && <form class='flex flex-col gap-2 border-t border-base-content/15 pt-3' onSubmit={event => { event.preventDefault(); if (query.trim()) void run('query') }}>
          <input id='remote-command' aria-label='Operación sobre artículos' class='input w-full' value={query} maxLength={250} placeholder='Precio, cantidad o descuento…' onInput={e => edit(e.currentTarget.value)} />
          <div class='grid grid-cols-2 gap-1'>
            {examples.map(([title, text]) => <button type='button' key={title} class='btn btn-sm btn-soft' onClick={() => edit(text)}>{title}</button>)}
          </div>
          {!preview && <button class='btn btn-accent btn-soft' disabled={!query.trim()}>Vista previa</button>}
        </form>}
      </div>
      <div class='min-w-0 flex flex-col gap-3 lg:border-l lg:pl-5 border-base-content/15'>
        {!sale.items.length && <p class='text-sm opacity-60 text-center'>Sin artículos</p>}
        {preview && <div class='flex gap-2 items-center text-sm'>
          <strong class='mr-auto'>{field === 'price' ? 'Precio unitario' : field === 'quantity' ? 'Cantidad' : 'Descuento'}</strong>
          <Button size='xs' onClick={() => setSelected(sale.items.filter(item => item.enabled).map(item => item.id))}>Todos</Button>
          <Button size='xs' onClick={() => setSelected([])}>Ninguno</Button>
        </div>}
        <div class='divide-y divide-base-content/15 max-h-[38dvh] lg:max-h-[55dvh] overflow-y-auto'>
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
      </div>
    </fieldset>
    {busy && <p role='status' class='text-sm'>Esperando al anfitrión…</p>}
    {error && <p role='alert' class='text-sm text-error'>{error}</p>}
    {message && <p role='status' class='text-sm text-accent'>{message}</p>}
    <button class='btn btn-ghost btn-xs self-start' disabled={busy} onClick={() => run('refresh')}>Actualizar venta</button>
  </div>
}
