import { sync } from '@/lib/sync'
import { useEffect, useState } from 'preact/hooks'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { getProduct } from '@/lib/api'

type ProductState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; product: ProductWithCodes }

export function useProduct (id: string) {
  const [state, setState] = useState<ProductState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let controller = new AbortController()
    const fresh = new URLSearchParams(window.location.search).get('edited') === '1'

    setState({ status: 'loading' })

    async function load () {
      controller.abort()
      const request = new AbortController()
      controller = request
      try {
        const product = await getProduct(id, request.signal, fresh)

        if (request.signal.aborted) return

        if (!product) {
          setState({ status: 'missing' })
          return
        }

        setState({ status: 'ready', product })
      } catch (err) {
        if (request.signal.aborted) return

        console.error('Error recuperando el producto', err)
        setState({ status: 'error' })
      }
    }

    const unsubscribe = sync.subscribeChanges(resource => {
      if (resource === 'products') void load()
    })
    void load()

    return () => {
      unsubscribe()
      controller.abort()
    }
  }, [id, attempt])

  function retry () {
    setAttempt((value) => value + 1)
  }

  return {
    product: state.status === 'ready' ? state.product : null,
    loading: state.status === 'loading',
    missing: state.status === 'missing',
    error: state.status === 'error',
    retry
  }
}
