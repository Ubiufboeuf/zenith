import { describe, expect, test } from 'bun:test'
import { MAX_IMAGE_BYTES, MAX_PRODUCT_IMAGES } from '@/constants/imageConstants'
import { validateImageFiles } from '@/lib/products/productImageValidation'

function createImage (size = 100, type = 'image/png') {
  return new File([new Uint8Array(size)], 'image.png', { type })
}

describe('Validación de imágenes de productos', () => {
  test('Permite crear productos sin imágenes', () => {
    expect(validateImageFiles([])).toBeUndefined()
  })

  test('Respeta el límite de imágenes por producto', () => {
    const images = Array.from(
      { length: MAX_PRODUCT_IMAGES },
      () => createImage()
    )

    expect(validateImageFiles(images)).toBeUndefined()
    expect(validateImageFiles([...images, createImage()])).toBeDefined()
  })

  test('Rechaza imágenes vacías o demasiado grandes', () => {
    expect(validateImageFiles([createImage(0)])).toBeDefined()
    expect(validateImageFiles([createImage(MAX_IMAGE_BYTES)])).toBeUndefined()
    expect(validateImageFiles([createImage(MAX_IMAGE_BYTES + 1)])).toBeDefined()
  })

  test('Rechaza formatos no admitidos', () => {
    expect(validateImageFiles([createImage(100, 'image/gif')])).toBeDefined()
    expect(validateImageFiles([createImage(100, 'application/pdf')])).toBeDefined()
    expect(validateImageFiles([createImage(100, 'image/webp')])).toBeUndefined()
    expect(validateImageFiles([createImage(100, 'image/jpeg')])).toBeUndefined()
  })
})
