import { useEffect, useState } from 'preact/hooks'
import type { DraftImage } from '@/lib/products/productDraft'

export function ImagePreview ({ image, class: className = '' }: { image: DraftImage; class?: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const objectURL = URL.createObjectURL(image.file)
    setUrl(objectURL)
    return () => URL.revokeObjectURL(objectURL)
  }, [image.file])
  return url ? <img src={url} alt={image.file.name} class={className} /> : null
}
