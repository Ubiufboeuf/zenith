import { ContextMenu } from '@/components/ui/contextMenu/ContextMenu'
import type { ContextMenuItem } from '@/types/ui/contextMenuTypes'
import { IconPlus } from '@/components/ui/Icons'

interface SalesContextMenuProps {
  newestFirst: boolean
  onNewestFirstChange: (value: boolean) => void
  searchQuery: string
  onClearSearch: () => void
}

export function SalesContextMenu ({ newestFirst, onNewestFirstChange, searchQuery, onClearSearch }: SalesContextMenuProps) {
  const searching = !!searchQuery.trim()
  const items: ContextMenuItem[] = [
    {
      id: 'new-sale',
      type: 'action',
      label: 'Nueva venta',
      icon: <IconPlus />,
      onSelect: () => window.location.assign('/sales/new')
    },
    { id: 'divider', type: 'separator' },
    { id: 'list', type: 'heading', label: 'Orden y búsqueda' },
    {
      id: 'order',
      type: 'submenu',
      label: 'Ordenar por',
      value: searching ? 'Relevancia' : newestFirst ? 'Recientes' : 'Antiguas',
      disabled: searching,
      items: [
        {
          id: 'recent',
          type: 'radio',
          label: 'Más recientes primero',
          checked: newestFirst,
          onChange: () => onNewestFirstChange(true)
        },
        {
          id: 'oldest',
          type: 'radio',
          label: 'Más antiguas primero',
          checked: !newestFirst,
          onChange: () => onNewestFirstChange(false)
        }
      ]
    },
    {
      id: 'clear-search',
      type: 'action',
      label: 'Limpiar búsqueda',
      disabled: !searchQuery,
      onSelect: onClearSearch
    }
  ]

  return <ContextMenu items={items} label='Opciones de ventas' />
}
