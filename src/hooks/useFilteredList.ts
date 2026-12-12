import { API_URL } from '@/constants/envConstants'
import type { ListFilters } from '@/types/filtersTypes'
import { useCallback, useEffect, useRef, useState } from 'preact/hooks'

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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const activeRequest = useRef<AbortController | null>(null)

  const load = useCallback(async (filters: ListFilters = {}) => {
    activeRequest.current?.abort()

    const controller = new AbortController()
    activeRequest.current = controller

    setLoading(true)
    setError(null)

    try {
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

      if (controller.signal.aborted) return false

      setItems(received)

      if (Object.values(filters).every((value) => value === undefined)) {
        setUnfilteredItems(received)
      }

      return true
    } catch (err) {
      if (controller.signal.aborted) return false

      setError(
        err instanceof Error ? err.message : 'Error de conexión'
      )

      return false
    } finally {
      if (activeRequest.current === controller) {
        setLoading(false)
      }
    }
  }, [resource, structure])

  useEffect(() => {
    void load()

    return () => activeRequest.current?.abort()
  }, [load])

  return {
    items,
    unfilteredItems,
    loading,
    error,
    load
  }
}
