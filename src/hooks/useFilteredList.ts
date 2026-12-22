import { sync } from '@/lib/sync'
import { filterProducts, filterSales } from '@/lib/sync/filters'
import { API_URL } from '@/constants/envConstants'
import type { ListFilters, ProductFilters, SalesFilters } from '@/types/filtersTypes'
import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { subscribeToProductCatalogChanges } from '@/lib/products/productCatalogChannel'

type Resource = 'products' | 'sales'

interface ListResponse {
  success: boolean
  message?: string
  products?: unknown[]
  sales?: unknown[]
  nextCursor?: string | null
}

export function useFilteredList<T> (
  resource: Resource,
  structure: (item: unknown) => T | undefined
) {
  const [items, setItems] = useState<T[]>([])
  const [unfilteredItems, setUnfilteredItems] = useState<T[]>([])
  const [filterKey, setFilterKey] = useState('{}')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const activeRequest = useRef<AbortController | null>(null)
  const activeFilters = useRef<ListFilters>({})
  const refreshRequested = useRef(false)

  const load = useCallback(async (filters: ListFilters = {}, refresh = false): Promise<boolean> => {
    activeRequest.current?.abort()

    const controller = new AbortController()
    activeRequest.current = controller

    if (!refresh) setLoading(true)
    setError(null)

    async function fetchItems (filters: ListFilters): Promise<T[]> {
      const received: T[] = []
      const cursors = new Set<string>()

      let cursor: string | null = null

      do {
        const res: Response = await fetch(`${API_URL}/${resource}`, {
          method: 'QUERY',
          headers: {
            'Content-Type': 'application/json'
          },
          signal: controller.signal,
          body: JSON.stringify({
            limit: 100,
            cursor,
            include: resource === 'products' ? ['codes'] : undefined,
            filters
          })
        })

        const data: ListResponse = await res.json()

        if (!res.ok || data.success !== true) {
          throw new Error(data.message ?? 'Error consultando Aegis')
        }

        const rows = data[resource]

        if (!Array.isArray(rows)) {
          throw new Error('Respuesta inválida de Aegis')
        }

        for (const row of rows) {
          const item = structure(row)

          if (item) received.push(item)
        }

        cursor = data.nextCursor ?? null

        if (cursor !== null) {
          if (typeof cursor !== 'string' || cursors.has(cursor)) {
            throw new Error('Cursor inválido o repetido')
          }

          cursors.add(cursor)
        }
      } while (cursor !== null)

      return received
    }

    try {
      const hasFilters = Object.values(filters).some((value) => value !== undefined)
      const localProducts = resource === 'products' ? await sync.read('products') : undefined
      const localSales = resource === 'sales' ? await sync.read('sales') : undefined
      if (controller.signal.aborted) return false
      const localItems = localProducts?.items ?? localSales?.items
      if (localItems) {
        const filtered = localProducts
          ? filterProducts(localProducts.items, filters as ProductFilters)
          : filterSales(localSales!.items, filters as SalesFilters)
        const convert = (rows: unknown[]) => rows.flatMap(row => {
          const item = structure(row)
          return item === undefined ? [] : [item]
        })
        setItems(convert(filtered))
        setUnfilteredItems(convert(localItems))
        activeFilters.current = filters
        setFilterKey(JSON.stringify(filters))
        return true
      }
      const received = await fetchItems(filters)

      const unfiltered = !hasFilters
        ? received
        : refresh
          ? await fetchItems({})
          : undefined

      if (controller.signal.aborted) return false

      setItems(received)
      activeFilters.current = filters
      setFilterKey(JSON.stringify(filters))

      if (unfiltered) setUnfilteredItems(unfiltered)

      return true
    } catch (err) {
      if (controller.signal.aborted) return false

      setError(
        err instanceof Error ? err.message : 'Error de conexión'
      )

      return false
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null
        setLoading(false)

        if (refreshRequested.current) {
          refreshRequested.current = false
          void load(activeFilters.current, true)
        }
      }
    }
  }, [resource, structure])

  useEffect(() => {
    function refresh () {
      if (activeRequest.current) {
        refreshRequested.current = true
        return
      }

      void load(activeFilters.current, true)
    }

    function restore (event: PageTransitionEvent) {
      if (event.persisted) refresh()
    }

    const unsubscribe = resource === 'products'
      ? subscribeToProductCatalogChanges(refresh)
      : undefined

    const unsubscribeSync = sync.subscribeChanges(changed => { if (changed === resource) refresh() })
    window.addEventListener('pageshow', restore)

    void load()

    return () => {
      unsubscribe?.()
      unsubscribeSync()
      window.removeEventListener('pageshow', restore)

      activeRequest.current?.abort()
      activeRequest.current = null
      refreshRequested.current = false
    }
  }, [load, resource])

  return {
    items,
    filterKey,
    unfilteredItems,
    loading,
    error,
    load
  }
}
