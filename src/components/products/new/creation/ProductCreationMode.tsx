import type { ProductCreationController } from '@/hooks/products/useProductCreation'
import { Icon } from '@/components/ui/Icon'
import { IconPackage, IconBoxes } from '@/components/ui/Icons'

export function ProductCreationMode ({ controller }: { controller: ProductCreationController }) {
  const { mode, saving, recovering, recoveryFailed, result, changeMode } = controller

  return (
    <div class='grid grid-cols-2 gap-2 p-1 rounded-xl border border-base-content/15 bg-base-100 max-w-xl'>
      <button type='button' disabled={saving || recovering || recoveryFailed || result?.status === 'unknown'} aria-pressed={mode === 'individual'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'individual' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('individual')}><Icon class='size-5 shrink-0'><IconPackage /></Icon><span><span class='block font-semibold text-sm'>Individual</span><span class='hidden sm:block text-xs opacity-70'>Un artículo a la vez</span></span></button>
      <button type='button' disabled={saving || recovering || recoveryFailed || result?.status === 'unknown'} aria-pressed={mode === 'batch'} class={`flex gap-3 items-center rounded-lg p-3 text-left ${mode === 'batch' ? 'bg-primary/10 text-primary' : 'text-base-content/60 shr:bg-base-200'}`} onClick={() => changeMode('batch')}><Icon class='size-5 shrink-0'><IconBoxes /></Icon><span><span class='block font-semibold text-sm'>Por lotes</span><span class='hidden sm:block text-xs opacity-70'>Tabla o importación</span></span></button>
    </div>
  )
}
