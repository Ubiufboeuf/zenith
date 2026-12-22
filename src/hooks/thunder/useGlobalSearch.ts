import { sync } from '@/lib/sync'
import { calc } from '@mangufaf/zalk'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createThunderCatalog } from '@/lib/thunder/catalog'
import { searchNavigation } from '@/lib/thunder/navigation'
import type { SaleCommand } from '@/lib/thunder/commands'
import { searchThunder } from '@/lib/thunder/search'
import { addSaleProduct, canAddSaleProduct } from '@/lib/thunder/saleContext'
import type { ProductResult, ThunderResult, ThunderSection, ThunderSource } from '@/lib/thunder/types'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { classifyQuery } from '@/lib/thunder/query'


const sectionOrder: ThunderSource[] = ['calculation', 'price-formula', 'line-formula', 'commands', 'navigation', 'products']
function isSalePage () {
  return location.pathname.replace(/\/$/, '') === '/sales/new' || canAddSaleProduct()
}

export function useGlobalSearch () {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController | null>(null)
  const catalog = useRef(createThunderCatalog())
  const [query, setQuery] = useState('')
  const [sections, setSections] = useState<Partial<Record<ThunderSource, ThunderSection>>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<ProductResult | null>(null)
  const [saleCommand, setSaleCommand] = useState<SaleCommand | null>(null)
  const [inSale, setInSale] = useState(false)

  const visibleSections = sectionOrder.flatMap((source) => {
    const section = sections[source]
    return section ? [section] : []
  })
  const results = visibleSections.flatMap((section) => section.results)
  const selected = results.find((result) => result.id === selectedId) ?? results[0]
  const canAdd = inSale && canAddSaleProduct()

  function search (text: string) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setQuery(text)
    setSections({})
    setSelectedId(null)
    setMessage('')
    setPreview(null)

    void searchThunder(text, {
      calculate: (expression, variables) => calc(expression, variables),
      inSale: isSalePage() && canAddSaleProduct(),
      searchNavigation,
      searchProducts: catalog.current.query
    }, controller.signal, (section) => {
      if (request.current !== controller || controller.signal.aborted) return
      setSections((previous) => ({ ...previous, [section.source]: section }))
    })
  }

  function open () {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    if (document.querySelector('dialog[open]')) return
    setSaleCommand(null)
    catalog.current.reset()
    setInSale(isSalePage())
    search('')
    dialog.showModal()
    inputRef.current?.focus()
  }

  function close () {
    request.current?.abort()
    dialogRef.current?.close()
  }

  useEffect(() => {
    function shortcut (event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || dialogRef.current?.open) return
      if (document.querySelector('dialog[open]')) return
      const active = document.activeElement
      const editing = active instanceof HTMLElement && (active.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName))
      const slash = event.key === '/' && !editing && !event.ctrlKey && !event.metaKey && !event.altKey
      const command = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey
      if (!slash && !command) return
      event.preventDefault()
      open()
    }

    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('keydown', shortcut)
      request.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (saleCommand === null && dialogRef.current?.open) inputRef.current?.focus()
  }, [saleCommand])

  useEffect(() => {
    if (preview) previewRef.current?.scrollIntoView({ block: 'nearest' })
  }, [preview])

  async function copy (value: string) {
    const currentRequest = request.current
    try {
      await navigator.clipboard.writeText(value)
      if (request.current === currentRequest) setMessage('Copiado al portapapeles')
    } catch {
      if (request.current === currentRequest) setMessage('No se pudo copiar. Puedes seleccionar el texto manualmente.')
    }
  }

  function activate (result: ThunderResult) {
    setMessage('')
    if (result.kind === 'calculation') {
      void copy(result.value)
      return
    }
    if (result.kind === 'command-example') {
      search(result.query)
      inputRef.current?.focus()
      return
    }
    if (result.kind === 'price-formula' || result.kind === 'line-formula') {
      if (!isSalePage() || !canAddSaleProduct()) {
        setMessage('Esta operación solo está disponible en una venta editable.')
        return
      }
      setSaleCommand(result)
      return
    }
    if (result.kind === 'navigation') {
      if (isSalePage()) window.open(result.href, '_blank', 'noopener,noreferrer')
      else location.assign(result.href)
      close()
      return
    }
    if (isSalePage() && canAddSaleProduct()) {
      if (addSaleProduct(result.product.id)) {
        close()
        return
      }
      setMessage('No se pudo agregar a la venta. Comprueba que el catálogo haya terminado de cargar.')
    }
    setPreview(result)
  }

  function moveSelection (direction: number) {
    if (!results.length) return
    const index = results.findIndex((result) => result.id === selected?.id)
    const next = results[(index + direction + results.length) % results.length]
    setSelectedId(next.id)
    document.getElementById(`thunder-${next.id}`)?.scrollIntoView({ block: 'nearest' })
  }

  useEffect(() => {
    function refresh () {
      catalog.current.reset()

      if (!dialogRef.current?.open || !inputRef.current) return

      const text = inputRef.current.value
      const intent = classifyQuery(text)

      if (intent.kind === 'search' && intent.text) {
        search(text)
      }
    }

    const unsubscribeCatalog = subscribeToProductCatalogChanges(() => {
      if (isSalePage() && canAddSaleProduct()) return

      refresh()
    })

    const unsubscribeSync = sync.subscribeChanges(resource => {
      if (resource === 'products' && !isSalePage()) refresh()
    })
    const unsubscribeSale = useNewSaleStore.subscribe((state, previous) => {
      if (!isSalePage() || state.products === previous.products) return

      refresh()
    })

    function restore (event: PageTransitionEvent) {
      if (event.persisted) refresh()
    }

    window.addEventListener('pageshow', restore)

    return () => {
      unsubscribeCatalog()
      unsubscribeSync()
      unsubscribeSale()
      window.removeEventListener('pageshow', restore)
    }
  }, [])


  function restoreFocus () {
    if (dialogRef.current?.open) return
    request.current?.abort()
    triggerRef.current?.focus()
  }

  function dismiss () {
    if (saleCommand) setSaleCommand(null)
    else close()
  }

  return {
    dialogRef, inputRef, triggerRef, previewRef, query, visibleSections, selected, message, preview,
    saleCommand, inSale, canAdd, open, close, restoreFocus, dismiss, search, activate, moveSelection,
    setSelectedId, setPreview, setSaleCommand, copy
  }
}

export type GlobalSearchController = ReturnType<typeof useGlobalSearch>
