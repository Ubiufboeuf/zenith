import { calc } from '@mangufaf/zalk'
import { useEffect, useRef, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconSearch, IconX } from '@/components/ui/Icons'
import { createThunderCatalog } from '@/lib/thunder/catalog'
import { searchNavigation } from '@/lib/thunder/navigation'
import type { SaleCommand } from '@/lib/thunder/commands'
import { searchThunder } from '@/lib/thunder/search'
import { addSaleProduct, canAddSaleProduct } from '@/lib/thunder/saleContext'
import type { ProductResult, ThunderResult, ThunderSection, ThunderSource } from '@/lib/thunder/types'
import { formatCurrency } from '@/utils/currencies'
import { SalePriceFormulaView } from './thunder/SalePriceFormulaView'
import { ThunderResultView } from './thunder/ThunderResultView'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { classifyQuery } from '@/lib/thunder/query'

const sectionOrder: ThunderSource[] = ['calculation', 'price-formula', 'line-formula', 'commands', 'navigation', 'products']
const sectionTitles: Record<ThunderSource, string> = {
  calculation: 'Calculadora',
  'price-formula': 'Operaciones',
  'line-formula': 'Operaciones',
  commands: 'Comandos disponibles',
  navigation: 'Navegación',
  products: 'Productos'
}

function isSalePage () {
  return location.pathname.replace(/\/$/, '') === '/sales/new' || canAddSaleProduct()
}

export function GlobalSearch () {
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
      unsubscribeSale()
      window.removeEventListener('pageshow', restore)
    }
  }, [])

  return <>
    <button
      ref={triggerRef}
      type='button'
      aria-label='Abrir Thunder, búsqueda global'
      title='Thunder · Ctrl+K'
      class='btn btn-ghost btn-sm md:w-80 md:justify-start md:border-base-content/20 md:bg-base-100 gap-2'
      onClick={open}
    >
      <Icon class='size-4 shrink-0 opacity-70'><IconSearch /></Icon>
      <span class='hidden md:block flex-1 text-left text-xs font-normal text-base-content/60'>Buscar, calcular o ejecutar...</span>
      <kbd class='kbd kbd-xs hidden md:inline-flex'>Ctrl K</kbd>
    </button>

    <dialog
      ref={dialogRef}
      aria-label='Thunder, búsqueda global'
      class='m-auto mt-[min(12vh,100px)] w-[calc(100%_-_1rem)] max-w-2xl max-h-[85dvh] overflow-visible bg-transparent p-0 text-base-content backdrop:bg-black/50'
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
      onCancel={(event) => {
        event.preventDefault()
        if (saleCommand) setSaleCommand(null)
        else close()
      }}
      onClose={() => {
        if (dialogRef.current?.open) return
        request.current?.abort()
        triggerRef.current?.focus()
      }}
      onKeyDown={(event) => {
        // No propagar F1/F2/Escape a la venta que está detrás del diálogo.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          if (saleCommand) setSaleCommand(null)
          else close()
        }
      }}
    >
      <div class='flex max-h-[85dvh] flex-col overflow-hidden rounded-xl border border-base-content/20 bg-base-100 shadow-2xl'>
        {saleCommand !== null ? <SalePriceFormulaView command={saleCommand} onBack={() => setSaleCommand(null)} onApplied={close} /> : <>
        <div class='flex items-center gap-3 border-b border-base-content/15 px-4 py-3'>
          <Icon class='size-5 shrink-0 opacity-70'><IconSearch /></Icon>
          <input
            ref={inputRef}
            aria-label='Buscar en Zenith'
            aria-controls='thunder-results'
            value={query}
            maxLength={250}
            autoComplete='off'
            placeholder='¿Qué quieres hacer?'
            class='min-w-0 flex-1 bg-transparent text-base outline-none'
            onInput={(event) => search(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.isComposing) return
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                moveSelection(event.key === 'ArrowDown' ? 1 : -1)
              } else if (event.key === 'Enter' && selected) {
                event.preventDefault()
                activate(selected)
              }
            }}
          />
          <Button size='sm' fill='ghost' shape='square' title='Cerrar Thunder' onClick={close}>
            <Icon class='size-4'><IconX /></Icon>
          </Button>
        </div>

        <div id='thunder-results' class='min-h-0 overflow-y-auto p-2'>
          {!query.trim() && <p class='px-3 py-2 text-xs text-base-content/60'>Escribe lo que quieres hacer o <strong>comandos</strong> para ver ejemplos. Usa <strong>buscar:</strong> para forzar una búsqueda literal.</p>}
          {visibleSections.map((section) => (
            <section key={section.source} class='mb-2 last:mb-0' aria-label={sectionTitles[section.source]}>
              <div class='flex items-center justify-between px-3 py-2 text-xs font-semibold text-base-content/60'>
                <span>{sectionTitles[section.source]}</span>
                {section.status === 'loading' && <span class='loading loading-spinner loading-xs' role='status' aria-label='Buscando' />}
              </div>
              {section.status === 'error' && <p class='px-3 py-2 text-sm text-error'>{section.message}</p>}
              {section.status === 'ready' && !section.results.length && <p class='px-3 py-1 text-xs text-base-content/50'>Sin coincidencias</p>}
              {section.results.map((result) => (
                <button
                  type='button'
                  key={result.id}
                  id={`thunder-${result.id}`}
                  aria-current={selected?.id === result.id ? 'true' : undefined}
                  class={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-base-content/50 ${selected?.id === result.id ? 'bg-base-200 ring-1 ring-inset ring-base-content/15' : ''}`}
                  onMouseEnter={() => setSelectedId(result.id)}
                  onFocus={() => setSelectedId(result.id)}
                  onClick={() => activate(result)}
                >
                  <ThunderResultView result={result} inSale={inSale} canAdd={canAdd} />
                </button>
              ))}
            </section>
          ))}

          {preview && <div ref={previewRef} class='mx-2 my-3 rounded-lg border border-base-content/20 bg-base-200 p-3'>
            <div class='flex justify-between gap-2'>
              <strong class='text-sm'>{preview.product.title}</strong>
              <Button size='xs' fill='ghost' title='Cerrar detalle' onClick={() => setPreview(null)}><Icon class='size-4'><IconX /></Icon></Button>
            </div>
            <p class='my-2 text-xs text-base-content/70'>{preview.product.subtitle}</p>
            <div class='grid grid-cols-2 gap-2 text-xs'>
              <span>Proveedor: {preview.product.provider || '—'}</span>
              <span>Stock: {preview.product.stock}</span>
              <span>Compra: {formatCurrency(preview.product.costPrice, preview.product.costCurrency)}</span>
              <span>Venta: {formatCurrency(preview.product.salePrice, preview.product.saleCurrency)}</span>
            </div>
            <div class='mt-3 flex flex-wrap gap-1'>
              {preview.product.codes.flatMap((entry) => entry ? [<Button key={entry.id} size='xs' fill='outline' title='Copiar código' onClick={() => void copy(entry.code)}>{entry.code}</Button>] : [])}
            </div>
          </div>}
        </div>

        <footer class='border-t border-base-content/15 px-4 py-3 text-xs text-base-content/60'>
          {message && <p class='mb-2 text-base-content' role='status'>{message}</p>}
          <div class='flex flex-wrap items-center justify-between gap-2'>
            <span class='font-semibold'>Thunder <span class='font-normal opacity-60'>· Experimental</span></span>
            <span class='flex gap-2'><span>↑ ↓ Elegir</span><span>↵ Ejecutar</span><span>Esc Cerrar</span></span>
          </div>
          {inSale && <p class='mt-2'>Venta en curso · La navegación se abre en otra pestaña.</p>}
        </footer>
        </>}
      </div>
    </dialog>
  </>
}
