import { useLayoutEffect, useMemo, useState } from 'preact/hooks'

type Search<T> = (query: string) => Promise<T[]>
type SearchFactory<T> = (items: T[]) => Search<T>

interface SearchState<T> {
  search: Search<T>
  query: string
  results: T[]
}

export function useLakeSearch<T> (items: T[], query: string, createSearch: SearchFactory<T>) {
  const search = useMemo(() => createSearch(items), [items, createSearch])
  const [state, setState] = useState<SearchState<T> | null>(null)

  const normalizedQuery = query.trim()
  const hasPreviousResults = state?.search === search
  const isCurrent = hasPreviousResults && state.query === normalizedQuery
  const searching = Boolean(normalizedQuery && !isCurrent)

  useLayoutEffect(() => {
    if (!normalizedQuery) {
      setState(null)
      return
    }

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
    results: normalizedQuery && hasPreviousResults ? state.results : items,
    searching
  }
}
