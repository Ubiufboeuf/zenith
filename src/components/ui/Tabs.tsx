/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Dispatch, StateUpdater } from 'preact/hooks'

interface Tab {
  id: string
  label?: string
  default?: boolean
}

interface Props {
  id: string
  tabs: Tab[]
  class?: string
  setter?: Dispatch<StateUpdater<any>>
}

export function Tabs ({ id: tabsId, tabs, class: className = '', setter }: Props) {
  return (
    <div class={`${className} tabs`}>
      { tabs.map(({ id, label, default: defaultChecked }) => (
        <input
          key={id}
          name={tabsId}
          type='radio'
          class='tab'
          aria-label={label}
          defaultChecked={defaultChecked}
          onInput={setter}
        />
      )) }
    </div>
  )
}
