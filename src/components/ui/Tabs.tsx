interface Tab {
  id: string
  label?: string
  default?: boolean
}

interface Props {
  id: string
  tabs: Tab[]
  class?: string
}

export function Tabs ({ id: tabsId, tabs, class: className = '' }: Props) {
  return (
    <div class={`${className} tabs`}>
      { tabs.map(({ id, label, default: defaultChecked }) => (
        <input key={id} name={tabsId} type='radio' class='tab' aria-label={label} defaultChecked={defaultChecked} />
      )) }
    </div>
  )
}
