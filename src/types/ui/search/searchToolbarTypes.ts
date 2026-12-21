export interface SearchSectionProps {
  id: string
  value?: string
  onScan?: () => void
  placeholder?: string
  cameraModal?: string
  filterModal?: string
  class?: string

  onSearch: (newQuery: string) => void
}
