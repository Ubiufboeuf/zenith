import { openModal } from '@/stores/modalStore'
import { Icon } from '../Icon'
import { IconCamera } from '../Icons'
import { Button } from '../Button'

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
    <Button
      class={className}
      title={title}
      aria-label={label || title}
      aria-haspopup='dialog'
      shape={label ? undefined : 'square'}
      disabled={disabled}
      onClick={open}
    >
      <Icon class={iconClass}>
        <IconCamera />
      </Icon>

      {label}
    </Button>
  )
}
