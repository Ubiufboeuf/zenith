import type { TargetedEvent } from 'preact'
import { Icon } from '../../Icon'
import { IconScan, IconSearch } from '../../Icons'
import { Filters } from './Filters'
import { SearchOptions } from './SearchOptions'
import type { SearchSectionProps } from '@/types/ui/search/searchToolbarTypes'
import { Keybinds } from '../../Keybinds'
import { useRef } from 'preact/hooks'

export function SearchSection ({ id, value, onScan, class: className = '', placeholder, filterModal, onSearch }: SearchSectionProps) {
  const handleInput = (event: TargetedEvent<HTMLInputElement>) => onSearch(event.currentTarget.value)
  const inputRef = useRef<HTMLInputElement>(null)
  
  return (
    <section class={`${className} w-full h-fit flex flex-row shrink-0 items-center gap-2`}>
      <div class='relative min-w-0 h-full w-full input transition-colors'>
        <Icon class='size-4 stroke-2 text-base-content opacity-50'>
          <IconSearch />
        </Icon>
        <input
          ref={inputRef}
          id={id}
          value={value}
          placeholder={placeholder}
          class='min-w-0 h-full w-full text-sm line-clamp-1 text-ellipsis'
          onInput={handleInput}
        />
        <Keybinds keys='escape' onBind={() => inputRef.current?.blur()} hidden />
      </div>
      {onScan && <button type='button' class='btn btn-square btn-ghost' title='Buscar por código' onClick={onScan}>
        <Icon class='size-5'><IconScan /></Icon>
      </button>}
      { filterModal && <Filters modal={filterModal} /> }
      <SearchOptions />
    </section>
  )
}
