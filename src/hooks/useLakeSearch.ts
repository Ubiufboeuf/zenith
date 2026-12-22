import { useLayoutEffect, useMemo, useState } from 'preact/hooks'

type Search<T> = (query: string) => Promise<T[]>
type SearchFactory<T> = (items: T[]) => Search<T>

interface SearchState<T> {
  search: Search<T>
  query: string
  results: T[]
}

export function useLakeSearch<T extends { id: string }> (items: T[], query: string, createSearch: SearchFactory<T>) {
  const search = useMemo(() => createSearch(items), [items, createSearch])
  const [state, setState] = useState<SearchState<T> | null>(null)

  const normalizedQuery = query.trim()
  const hasPreviousResults = state?.query === normalizedQuery
  const searching = Boolean(normalizedQuery && !hasPreviousResults)
  const displayed = useMemo(() => {
    if (!normalizedQuery || !state || state.query !== normalizedQuery) return normalizedQuery ? [] : items
    if (state.search === search) return state.results
    const current = new Map(items.map(item => [item.id, item]))
    return state.results.flatMap(item => {
      const updated = current.get(item.id)
      return updated ? [updated] : []
    })
  }, [items, state, normalizedQuery, search])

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
    results: displayed,
    searching
  }
}
