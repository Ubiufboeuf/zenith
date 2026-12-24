import { useInventory } from '@/lib/dashboard/cards'
import { Icon } from '../ui/Icon'
import { IconAlert, IconCritical, IconPackage } from '../ui/Icons'

export const shortCategories: Record<string, string> = {
  procesadores: 'CPU',
  'memoria ram': 'RAM',
  'memorias ram': 'RAM',
  perifericos: 'I/O',
  'periféricos': 'I/O'
}

export function getShortCategory (cat: string): string {
  return shortCategories[cat.toLowerCase()] ?? cat
}

export function LowStock () {
  const { state, products, warning, critic } = useInventory()
  return (
    <div class={`${state} group card h-full w-full flex flex-col overflow-hidden gap-4 p-6 border [.critic]:border-error/50 [.warning]:border-warning/50 border-base-content/20 bg-base-100`}>
      <div class='flex items-center justify-between gap-2 flex-wrap'>
        <div class='flex items-center gap-2 flex-wrap'>
          <Icon class='group-[.critic]:text-error group-[.warning]:text-warning text-neutral-500'>
            { state === 'critic' && <IconCritical /> }
            { state === 'warning' && <IconAlert /> }
            { state === 'normal' && <IconPackage /> }
          </Icon>
          <span class='px-2 text-md font-bold text-base-content group-[.critic]:text-error group-[.warning]:text-warning'>Inventario</span>
        </div>
        <div class='flex items-center gap-2 flex-wrap'>
          { warning ? <span class='badge badge-soft badge-warning font-medium text-xs'>Bajo · {warning}</span> : '' }
          { critic ? <span class='badge badge-soft badge-error font-medium text-xs'>Crítico · {critic}</span> : '' }
        </div>
      </div>
      <div class='h-full w-full flex overflow-y-auto scrollbar-thin'>
        <ul class='list h-fit w-full'>
          { products.map(({ id, title, category, stock }) => {
            const state =
              stock <= 0 ? 'critic' : 'warning'

            const shortCategory = getShortCategory(category)
              
            return (
              <li key={`low-stock-${id}`} class='list-row text-wrap'>
                <a href={`/products/${id}`} title={title} class='link link-hover list-col-grow font-semibold line-clamp-2'>
                  {title}
                </a>
                <span class='text-base-content/50 list-col-grow text-nowrap text-end'>{shortCategory ? `(${shortCategory})` : '—'}</span>
                <span class={`${state} badge badge-sm [.critic]:badge-error [.warning]:badge-warning [.normal]:badge-soft`}>{stock}</span>
              </li>
            )
          }) }
        </ul>
      </div>
    </div>
  )
}
