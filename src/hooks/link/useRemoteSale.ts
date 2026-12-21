import { useEffect, useRef, useState } from 'preact/hooks'
import { link } from '@/models/link'
import type { ScanMatch } from '@/lib/sales/scanMatches'
import type { LinkDestination, LinkedPreview, LinkedSale } from '@/types/linkTypes'
import { beep } from '@/lib/link/scanFeedback'
import { closeModal, MODALS } from '@/stores/modalStore'

export type RemoteSaleMode = 'hub' | 'assistant' | 'mirror' | 'products'

export function useRemoteSale () {
  const host = link.getHost()
  const [mode, setMode] = useState<RemoteSaleMode>('hub')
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
    if (!next || next.paused || (previous && previous.draftId !== next.draftId)) {
      setScanning(false)
      closeModal(MODALS.CAMERA_LINK_SALE)
    }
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

  function enter (target: RemoteSaleMode) {
    setMessage('')
    setError('')
    setPreview(undefined)
    setMode(target)
  }

  function prepareScanner () {
    if (!latest.current || latest.current.paused) return false

    setMessage('')
    setError('')
    setPreview(undefined)
    setPaused(false)

    return true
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


  function chooseProduct (id: string) {
    if (!pending) return
    setPending(undefined)
    void run('scan', pending.code, id)
  }

  return {
    host, mode, sale, asking, last, pending, count, paused, preview, selected, query, code,
    scanning, busy, error, message, enter, prepareScanner, navigate, run, edit, setCode, setSelected,
    setPreview, setPaused, setScanning, chooseProduct, cancelChoice: () => setPending(undefined)
  }
}

export type RemoteSaleController = ReturnType<typeof useRemoteSale>
