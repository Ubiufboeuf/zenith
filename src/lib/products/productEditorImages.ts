import { MAX_PRODUCT_IMAGES } from '@/constants/imageConstants'
import type { DraftImage } from './productDraft'
import { validateImageFiles } from './productImageValidation'

export interface ExistingProductImage {
  id: string
  file?: never
  url: string
  thumbnailUrl: string
  name: string
}

export type ProductEditorImage = DraftImage | ExistingProductImage

export function validateEditorImages (images: ProductEditorImage[], incoming: File[]) {
  if (images.length + incoming.length > MAX_PRODUCT_IMAGES) {
    return `Puedes agregar hasta ${MAX_PRODUCT_IMAGES} imágenes`
  }
  return validateImageFiles([
    ...images.flatMap(image => image.file ? [image.file] : []),
    ...incoming
  ])
}
