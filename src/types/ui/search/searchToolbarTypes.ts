import type { ComponentChildren } from 'preact'

export interface SearchSectionProps {
  id: string
  value?: string
  onScan?: () => void
  placeholder?: string
  cameraModal?: string
  filterModal?: string
  class?: string
  options?: ComponentChildren

  onSearch: (newQuery: string) => void
}
