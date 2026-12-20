import { expect, test } from 'bun:test'
import { createProductDraft } from '@/lib/products/productDraft'
import { scanProductCode } from '@/lib/products/scanProductCode'

test('Lecturas sucesivas conservan el principal, los ceros y los demás campos', () => {
  const draft = { ...createProductDraft(), title: 'Café' }
  Object.assign(draft, scanProductCode(draft, ' 00123 ', 'MAIN'))
  Object.assign(draft, scanProductCode(draft, '00456', 'BARCODE_INTERNAL'))
  expect(draft.mainCode).toBe('00123')
  expect(draft.title).toBe('Café')
  expect(draft.codes.map(entry => entry.code)).toEqual(['00456'])
  for (const value of ['00123', ' 00456 ', '', ' '.repeat(5), 'x'.repeat(129)]) {
    expect(() => scanProductCode(draft, value, 'BARCODE_INTERNAL')).toThrow()
  }
})

test('Una fila secundaria vacía conserva el tipo y el identificador elegidos', () => {
  const draft = createProductDraft()
  draft.mainCode = '999'
  draft.codes.push({ id: 'row', type: 'BARCODE_PROVIDER', code: '' })
  expect(scanProductCode(draft, '008', 'BARCODE_PROVIDER')).toEqual({ codes: [{ id: 'row', type: 'BARCODE_PROVIDER', code: '008' }] })
})

test('Un secundario puede ser la primera lectura y el principal nunca se pisa', () => {
  const draft = createProductDraft()
  Object.assign(draft, scanProductCode(draft, '0007', 'QR_INTERNAL'))
  expect(draft.mainCode).toBe('')
  expect(draft.codes[0]?.type).toBe('QR_INTERNAL')
  Object.assign(draft, scanProductCode(draft, '9', 'MAIN'))
  expect(() => scanProductCode(draft, '10', 'MAIN')).toThrow()
  expect(draft.mainCode).toBe('9')
})
