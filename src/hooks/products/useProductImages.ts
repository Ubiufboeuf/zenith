import { useEffect, useState } from 'preact/hooks'
import type { ProductImage } from '@/types/products/productTypes'
import { getProductImages } from '@/lib/api'

type GalleryState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; images: ProductImage[] }

export function useProductImages (id: string) {
  const [state, setState] = useState<GalleryState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    setState({ status: 'loading' })

    async function load () {
      try {
        const images = await getProductImages(id, controller.signal)

        if (controller.signal.aborted) return

        setState({ status: 'ready', images })
      } catch (err) {
        if (controller.signal.aborted) return

        console.error('Error recuperando las imágenes', err)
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
    images: state.status === 'ready' ? state.images : [],
    loading: state.status === 'loading',
    error: state.status === 'error',
    retry
  }
}
