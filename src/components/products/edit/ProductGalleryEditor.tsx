import { API_URL } from '@/constants/envConstants'
import type { ExistingProductImage, ProductEditorImage } from '@/lib/products/productEditorImages'
import { ProductImagesEditor } from '../new/ProductImagesEditor'

export interface EditableImage {
  id: string
  file?: File
}

export function ProductGalleryEditor ({ id, images, onChange }: {
  id: string
  images: EditableImage[]
  onChange: (images: EditableImage[]) => void
}) {
  const base = API_URL + '/products/' + encodeURIComponent(id) + '/images/'
  const editorImages: ProductEditorImage[] = images.map((image, index) => {
    if (image.file) return { id: image.id, file: image.file }

    const url = base + encodeURIComponent(image.id)
    return {
      id: image.id,
      name: 'Imagen ' + (index + 1),
      url,
      thumbnailUrl: url + '/thumbnail'
    }
  })

  return <ProductImagesEditor<ExistingProductImage>
    images={editorImages}
    onChange={next => onChange(next.map(image => image.file ? { id: image.id, file: image.file } : { id: image.id }))}
  />
}
