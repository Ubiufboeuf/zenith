import type { RefObject, TargetedEvent } from 'preact'
import { useId } from 'preact/hooks'

export interface SelectOption {
  id: string
  label: string | number
  default?: boolean
  selectable?: boolean
}

interface SelectProps {
  ariaLabel?: string
  selectRef?: RefObject<HTMLSelectElement>
  options: (SelectOption | string)[]
  defaultValue?: SelectOption | string
  value?: string
  class?: string
  onChange?: (option: SelectOption) => void
  disabled?: boolean
}

export function Select ({ ariaLabel, selectRef, options, defaultValue, value, onChange, class: className = '', disabled }: SelectProps) {
  const selectId = useId()

  function handleChange (event: TargetedEvent<HTMLSelectElement>) {
    const select = event.currentTarget
    const optionElement = select.selectedOptions[0]

    const value = optionElement.value
    let op

    for (const option of options) {
      if (typeof option === 'string' && option === value) {
        op = { id: option, label: option }
      }

      if (typeof option !== 'string' && option.id === value) {
        op = option
      }
    }
    
    if (!op) return
    
    onChange?.(op)
  }

  return (
    <select
      aria-label={ariaLabel}
      ref={selectRef}
      defaultValue={
        value === undefined
          ? typeof defaultValue === 'string'
            ? defaultValue
            : defaultValue?.id
          : undefined
      }
      value={value}
      class={`${className} ${disabled ? 'cursor-default!' : ''} select cursor-pointer`}
      onChange={handleChange}
      disabled={disabled}
    >
      { options.map((option) => {
        if (typeof option === 'string') {
          return (
            <option key={`select-${selectId}-optionstr-${option}`} value={option}>
              {option}
            </option>
          )
        }

        const { id, label, default: defaultOpt, selectable = true } = option
        return (
          <option key={id} value={id} selected={value === undefined ? defaultOpt : undefined} disabled={!selectable}>
            {label}
          </option>
        )
      }) }
    </select>
  )
}
