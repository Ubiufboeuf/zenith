import type { ComponentChildren } from 'preact'

interface BaseItem {
  id: string
  label: string
  icon?: ComponentChildren
  disabled?: boolean
}

export type ContextMenuItem =
  | { type: 'separator', id: string }
  | { type: 'heading', id: string, label: string }
  | (BaseItem & {
    type: 'action'
    danger?: boolean
    shortcut?: string
    closeOnSelect?: boolean
    onSelect: () => void
  })
  | (BaseItem & {
    type: 'checkbox' | 'radio'
    checked: boolean
    closeOnSelect?: boolean
    onChange: (checked: boolean) => void
  })
  | (BaseItem & {
    type: 'submenu'
    value?: string
    items: readonly ContextMenuItem[]
  })

export interface ContextMenuTrigger {
  id: string
  isOpen: boolean
  open: (event: MouseEvent) => void
  openAt: (event: MouseEvent) => void
}

export interface ContextMenuProps {
  items: readonly ContextMenuItem[]
  label?: string
  class?: string
  trigger?: (context: ContextMenuTrigger) => ComponentChildren
}
