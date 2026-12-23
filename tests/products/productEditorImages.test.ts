import { expect, test } from 'bun:test'
import { validateEditorImages, type ExistingProductImage } from '@/lib/products/productEditorImages'

const remote = (id: number): ExistingProductImage => ({
  id: String(id), url: 'https://example.test/full/' + id, thumbnailUrl: 'https://example.test/thumb/' + id, name: 'Imagen ' + id
})

test('cuenta imágenes existentes sin validarlas como archivos locales', () => {
  const file = new File(['image'], 'photo.webp', { type: 'image/webp' })
  expect(validateEditorImages(Array.from({ length: 9 }, (_, i) => remote(i)), [file])).toBeUndefined()
  expect(validateEditorImages(Array.from({ length: 10 }, (_, i) => remote(i)), [file])).toBeTruthy()
})

test('valida las imágenes locales nuevas y las que están en la galería', () => {
  const invalid = new File(['text'], 'photo.txt', { type: 'text/plain' })
  expect(validateEditorImages([remote(1)], [invalid])).toBeTruthy()
  expect(validateEditorImages([{ id: 'new', file: invalid }], [])).toBeTruthy()
})
