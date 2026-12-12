export interface SearchSectionProps {
  id: string
  placeholder?: string
  filterModal?: string
  class?: string

  onSearch: (newQuery: string) => void
}
