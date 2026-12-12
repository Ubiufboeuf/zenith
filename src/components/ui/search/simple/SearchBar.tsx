import type { RefObject, TargetedFocusEvent } from 'preact'
import { Icon } from '../../Icon'
import { IconSearch } from '../../Icons'

interface Props {
  searchRef?: RefObject<HTMLInputElement>
  placeholder?: string
  value?: string
  class?: string
  onSearch?: (query: string) => void
  onBlur?: (event: TargetedFocusEvent<HTMLInputElement>) => void
}

export function SearchBar ({ searchRef, placeholder, class: className = '', onBlur, value, onSearch }: Props) {
  return (
    <div class={`${className} input`}>
      <Icon class='size-4 opacity-50'>
        <IconSearch />
      </Icon>
      <input
        ref={searchRef}
        placeholder={placeholder}
        value={value}
        class='h-full w-full text-sm line-clamp-1 text-ellipsis'
        onBlur={onBlur}
        onInput={(event) => onSearch?.(event.currentTarget.value)}
      />
    </div>
  )
}
