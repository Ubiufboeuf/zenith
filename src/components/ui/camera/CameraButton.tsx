import { openModal } from '@/stores/modalStore'
import { Icon } from '../Icon'
import { IconCamera } from '../Icons'

interface CameraButtonProps {
  modal: string
  label?: string
  title?: string
  class?: string
  iconClass?: string
  disabled?: boolean
  beforeOpen?: () => boolean | void
}

export function CameraButton ({ modal, label, title = 'Cámara', class: className = 'btn-soft', iconClass = 'size-5', disabled, beforeOpen }: CameraButtonProps) {
  function open () {
    if (disabled || beforeOpen?.() === false) return
    openModal(modal)
  }

  return (
    <button
      type='button'
      class={`btn ${className}`}
      title={title}
      aria-label={label || title}
      aria-haspopup='dialog'
      disabled={disabled}
      onClick={open}
    >
      <Icon class={iconClass}>
        <IconCamera />
      </Icon>

      {label}
    </button>
  )
}
