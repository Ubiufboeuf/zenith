import type { GlobalSearchController } from '@/hooks/thunder/useGlobalSearch'
import type { ThunderSource } from '@/lib/thunder/types'
import { ThunderResultView } from './ThunderResultView'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconX } from '@/components/ui/Icons'
import { formatCurrency } from '@/utils/currencies'

const sectionTitles: Record<ThunderSource, string> = {
  calculation: 'Calculadora',
  'price-formula': 'Operaciones',
  'line-formula': 'Operaciones',
  commands: 'Comandos disponibles',
  navigation: 'Navegación',
  products: 'Productos'
}

export function ThunderResults ({ controller }: { controller: GlobalSearchController }) {
  const { query, visibleSections, selected, setSelectedId, activate, inSale, canAdd, preview, previewRef, setPreview, copy } = controller

  return (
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
  )
}
