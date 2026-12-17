import { MAX_IMAGE_BYTES, MAX_PRODUCT_IMAGES, PRODUCT_IMAGE_TYPES } from '@/constants/imageConstants'

export function validateImageFile (file: File): string | undefined {
  if (!PRODUCT_IMAGE_TYPES.includes(file.type)) {
    return 'Solo se admiten imágenes JPG, PNG y WebP'
  }

  if (file.size === 0) {
    return 'La imagen está vacía'
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Cada imagen puede pesar hasta 10 MiB'
  }
}

export function validateImageFiles (files: File[]): string | undefined {
  if (files.length > MAX_PRODUCT_IMAGES) {
    return `Puedes agregar hasta ${MAX_PRODUCT_IMAGES} imágenes`
  }

  for (const file of files) {
    const error = validateImageFile(file)

    if (error) return error
  }
}
