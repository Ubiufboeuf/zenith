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
    const controller = new AbortController()

    setState({ status: 'loading' })

    async function load () {
      try {
        const product = await getProduct(id, controller.signal)

        if (controller.signal.aborted) return

        if (!product) {
          setState({ status: 'missing' })
          return
        }

        setState({ status: 'ready', product })
      } catch (err) {
        if (controller.signal.aborted) return

        console.error('Error recuperando el producto', err)
        setState({ status: 'error' })
      }
    }

    load()

    return () => controller.abort()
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
