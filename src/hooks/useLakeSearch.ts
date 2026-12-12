import { useEffect, useMemo, useState } from 'preact/hooks'

type Search<T> = (query: string) => Promise<T[]>
type SearchFactory<T> = (items: T[]) => Search<T>

interface SearchState<T> {
  search: Search<T>
  query: string
  results: T[]
}

export function useLakeSearch<T> (items: T[], query: string, createSearch: SearchFactory<T>) {
  const search = useMemo(() => createSearch(items), [items, createSearch])
  const emptyResults = useMemo<T[]>(() => [], [])
  const [state, setState] = useState<SearchState<T> | null>(null)

  const normalizedQuery = query.trim()
  const isCurrent = state?.search === search && state?.query === normalizedQuery

  useEffect(() => {
    if (!normalizedQuery) return

    let cancelled = false

    search(normalizedQuery)
      .then((results) => {
        if (!cancelled) setState({ search, query: normalizedQuery, results })
      })
      .catch((error) => {
        if (cancelled) return

        console.error('Error de búsqueda:', error)
        setState({ search, query: normalizedQuery, results: [] })
      })

    return () => {
      cancelled = true
    }
  }, [search, normalizedQuery])

  return {
    results: !normalizedQuery ? items : isCurrent ? state.results : emptyResults,
    searching: Boolean(normalizedQuery && !isCurrent)
  }
}
