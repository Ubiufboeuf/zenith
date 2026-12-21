import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconSearch, IconX } from '@/components/ui/Icons'
import { SalePriceFormulaView } from './thunder/SalePriceFormulaView'
import { ThunderResults } from './thunder/ThunderResults'
import { useGlobalSearch } from '@/hooks/thunder/useGlobalSearch'

export function GlobalSearch () {
  const controller = useGlobalSearch()
  const { triggerRef, dialogRef, open, close, dismiss, restoreFocus, saleCommand, setSaleCommand, inputRef, query, search, selected, moveSelection, activate, message, inSale } = controller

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
      class='m-auto mt-[min(12vh,100px)] w-[calc(100%-1rem)] max-w-2xl max-h-[85dvh] overflow-visible bg-transparent p-0 text-base-content backdrop:bg-black/50'
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
      onCancel={(event) => {
        event.preventDefault()
        dismiss()
      }}
      onClose={restoreFocus}
      onKeyDown={(event) => {
        // No propagar F1/F2/Escape a la venta que está detrás del diálogo.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          dismiss()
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

        <ThunderResults controller={controller} />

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
