import { useEffect, useState } from 'preact/hooks'
import type { ProductEditorImage } from '@/lib/products/productEditorImages'

export function ImagePreview ({ image, class: className = '', thumbnail = false }: { image: ProductEditorImage; class?: string; thumbnail?: boolean }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!image.file) {
      setUrl('')
      return
    }
    const objectURL = URL.createObjectURL(image.file)
    setUrl(objectURL)
    return () => URL.revokeObjectURL(objectURL)
  }, [image.file])
  if (!image.file) return <img src={thumbnail ? image.thumbnailUrl : image.url} alt={image.name} class={className} loading={thumbnail ? 'lazy' : undefined} />
  return url ? <img src={url} alt={image.file.name} class={className} /> : null
}
