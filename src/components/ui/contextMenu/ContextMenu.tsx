import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { ContextMenuItem, ContextMenuProps } from '@/types/ui/contextMenuTypes'
import { IconCheck, IconChevron, IconDots } from '../Icons'
import './ContextMenu.css'

type Point = { x: number, y: number }

function position (menu: HTMLElement, target: HTMLElement, point?: Point) {
  const rect = target.getBoundingClientRect()
  const { width, height } = menu.getBoundingClientRect()
  const margin = 8
  const right = document.documentElement.clientWidth - margin
  const bottom = window.innerHeight - margin
  const left = point?.x ?? rect.right - width
  let top = point?.y ?? rect.bottom + 6
  if (!point && top + height > bottom && rect.top > bottom - rect.bottom) {
    top = rect.top - height - 6
  }
  menu.style.left = Math.max(margin, Math.min(left, right - width)) + 'px'
  menu.style.top = Math.max(margin, Math.min(top, bottom - height)) + 'px'
}

function actions (menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
}

export function ContextMenu ({ items, label = 'Opciones', class: className = '', trigger }: ContextMenuProps) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLElement | null>(null)
  const point = useRef<Point | undefined>(undefined)
  const focusId = useRef<string | undefined>(undefined)
  const [isOpen, setOpen] = useState(false)
  const [path, setPath] = useState<string[]>([])
  let entries = items
  let title = label
  for (const key of path) {
    const parent = entries.find(item => item.id === key)
    if (parent?.type !== 'submenu') break
    entries = parent.items
    title = parent.label
  }

  function close (restore = true) {
    const menu = panel.current
    if (menu?.matches(':popover-open')) menu.hidePopover()
    if (restore) source.current?.focus({ preventScroll: true })
  }

  function back () {
    focusId.current = path.at(-1)
    setPath(path.slice(0, -1))
  }

  function invoke (event: MouseEvent, atPointer: boolean) {
    const target = event.currentTarget
    const menu = panel.current
    if (!(target instanceof HTMLElement) || !menu || !items.length) return
    event.preventDefault()
    event.stopPropagation()
    if (!atPointer && menu.matches(':popover-open')) return close()
    source.current = target
    point.current = atPointer ? { x: event.clientX, y: event.clientY } : undefined
    if (menu.matches(':popover-open')) setPath([])
    else menu.showPopover({ source: target })
  }

  useLayoutEffect(() => {
    const menu = panel.current
    if (!menu) return
    function sync (event: Event) {
      const opening = (event as ToggleEvent).newState === 'open'
      setOpen(opening)
      if (!opening) {
        point.current = undefined
        focusId.current = undefined
        setPath([])
      }
    }
    menu.addEventListener('beforetoggle', sync)
    return () => menu.removeEventListener('beforetoggle', sync)
  }, [])

  useLayoutEffect(() => {
    const menu = panel.current
    const target = source.current
    if (!isOpen || !menu || !target) return
    const align = () => position(menu, target, point.current)
    align()
    const buttons = actions(menu)
    const selected = buttons.find(button => button.dataset.item === focusId.current && focusId.current !== undefined)
    const first = buttons.find(button => button.getAttribute('aria-checked') === 'true') ??
      buttons.find(button => !button.hasAttribute('data-back'))
    focusId.current = undefined
    const initial = selected ?? first ?? buttons[0] ?? menu
    const focus = () => initial.focus({ preventScroll: true })
    if (menu.matches(':popover-open')) focus()
    else menu.addEventListener('toggle', focus, { once: true })
    const observer = new ResizeObserver(align)
    observer.observe(menu)
    function scroll (event: Event) {
      if (event.target instanceof Node && menu?.contains(event.target)) return
      close(false)
    }
    window.addEventListener('resize', align)
    window.addEventListener('scroll', scroll, true)
    return () => {
      menu.removeEventListener('toggle', focus)
      observer.disconnect()
      window.removeEventListener('resize', align)
      window.removeEventListener('scroll', scroll, true)
    }
  }, [isOpen, path])

  function select (item: ContextMenuItem) {
    if (item.type === 'separator' || item.type === 'heading' || item.disabled) return
    if (item.type === 'submenu') {
      setPath([...path, item.id])
      return
    }
    if (item.closeOnSelect ?? (item.type !== 'checkbox')) close()
    if (item.type === 'action') item.onSelect()
    else item.onChange(item.type === 'radio' || !item.checked)
  }

  function keyboard (event: KeyboardEvent) {
    event.stopPropagation()
    const menu = panel.current
    if (!menu) return
    if (event.key === 'Tab') return close()
    const buttons = actions(menu)
    const index = buttons.findIndex(button => button === document.activeElement)
    let next = index
    switch (event.key) {
      case 'Escape':
      case 'ArrowLeft':
        event.preventDefault()
        if (path.length) back()
        else close()
        return
      case 'ArrowRight':
        if (buttons[index]?.hasAttribute('aria-haspopup')) buttons[index].click()
        break
      case 'ArrowDown': next = (index + 1) % buttons.length; break
      case 'ArrowUp': next = index <= 0 ? buttons.length - 1 : index - 1; break
      case 'Home': next = 0; break
      case 'End': next = buttons.length - 1; break
      default: return
    }
    event.preventDefault()
    if (next !== index) buttons[next]?.focus()
  }

  return (
    <>
      {trigger ? trigger({ id, isOpen, open: event => invoke(event, false), openAt: event => invoke(event, true) }) : (
        <button
          ref={element => { source.current = element }}
          type='button'
          class='btn btn-ghost btn-square zcm-trigger'
          aria-haspopup='menu'
          aria-expanded={isOpen}
          aria-controls={id}
          aria-label={label}
          title={label}
          disabled={!items.length}
          popovertarget={id}
        >
          <span class='size-4'><IconDots vertical /></span>
        </button>
      )}

      <div id={id} ref={panel} popover='auto' role='menu' aria-label={title} tabIndex={-1}
        class={`zcm ${className}`} onKeyDown={keyboard} onKeyUp={event => event.stopPropagation()}
        onClick={event => event.stopPropagation()}>
        {path.length > 0 && (
          <button type='button' role='menuitem' tabIndex={-1} data-back='' onClick={back}>
            <span class='zcm-icon'><IconChevron direction='left' /></span>{title}
          </button>
        )}
        {entries.map(item => {
          if (item.type === 'separator') return <div key={item.id} role='separator' />
          if (item.type === 'heading') return <div key={item.id} class='zcm-heading' role='presentation'>{item.label}</div>
          const checkable = item.type === 'checkbox' || item.type === 'radio'
          return (
            <button
              type='button' key={item.id} data-item={item.id} tabIndex={-1}
              role={item.type === 'radio' ? 'menuitemradio' : item.type === 'checkbox' ? 'menuitemcheckbox' : 'menuitem'}
              aria-checked={checkable ? item.checked : undefined}
              aria-haspopup={item.type === 'submenu' ? 'menu' : undefined}
              disabled={item.disabled || (item.type === 'submenu' && !item.items.length)}
              class={item.type === 'action' && item.danger ? 'text-error' : ''}
              onClick={() => select(item)}
            >
              {item.icon && <span class='zcm-icon' aria-hidden='true'>{item.icon}</span>}
              <span class='zcm-label'>{item.label}</span>
              {checkable && item.checked && <span class='zcm-check'><IconCheck /></span>}
              {item.type === 'action' && item.shortcut && <kbd>{item.shortcut}</kbd>}
              {item.type === 'submenu' && <>
                <span class='zcm-value'>{item.value}</span>
                <span class='zcm-arrow'><IconChevron direction='right' /></span>
              </>}
            </button>
          )
        })}
      </div>
    </>
  )
}
