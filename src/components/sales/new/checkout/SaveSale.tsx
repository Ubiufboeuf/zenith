import { ButtonWithStates } from '@/components/ui/ButtonWithStates'
import { IconSave } from '@/components/ui/Icons'
import type { ButtonProps, State } from '@/types/ui/buttonTypes'
import type { ComponentChildren } from 'preact'

interface Props extends ButtonProps {
  children: ComponentChildren
  state: State
  onSave: () => void
}

export function SaveSale ({
  children,
  onSave,
  state,
  color,
  fill,
  class: className = '',
  disabled
}: Props) {
  return (
    <ButtonWithStates
      state={state}
      applier={onSave}
      icon={IconSave}
      color={color}
      fill={fill}
      class={className}
      disabled={disabled}
    >
      { state === 'idle' && <span>{children}</span> }
      { state === 'loading' && <span>Guardando...</span> }
      { state === 'success' && <span>¡Guardado!</span> }
      { state === 'failure' && <span>No se pudo guardar</span> }
    </ButtonWithStates>
  )
}
