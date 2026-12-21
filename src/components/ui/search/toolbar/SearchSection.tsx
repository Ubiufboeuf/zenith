import type { TargetedEvent } from 'preact'
import { Icon } from '../../Icon'
import { IconSearch } from '../../Icons'
import { Filters } from './Filters'
import { SearchOptions } from './SearchOptions'
import type { SearchSectionProps } from '@/types/ui/search/searchToolbarTypes'
import { Keybinds } from '../../Keybinds'
import { useRef } from 'preact/hooks'
import { CameraButton } from '../../camera/CameraButton'

export function SearchSection ({ id, value, class: className = '', placeholder, cameraModal, filterModal, options, onSearch }: SearchSectionProps) {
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
      { cameraModal && (
        <CameraButton
          modal={cameraModal}
          class='btn-outline bg-base-100 not-sm:btn-square not-hover:border-base-content/20'
          iconClass='size-4'
        />
      ) }
      { filterModal && <Filters modal={filterModal} /> }
      { options ?? <SearchOptions /> }
    </section>
  )
}
