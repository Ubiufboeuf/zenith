import { expect, test } from 'bun:test'
import { createProductDraft } from '@/lib/products/productDraft'
import { scanProductCode } from '@/lib/products/scanProductCode'

test('Lecturas sucesivas conservan el principal, los ceros y los demás campos', () => {
  const draft = { ...createProductDraft(), title: 'Café' }
  Object.assign(draft, scanProductCode(draft, ' 00123 '))
  Object.assign(draft, scanProductCode(draft, '00456'))
  expect(draft.mainCode).toBe('00123')
  expect(draft.title).toBe('Café')
  expect(draft.codes.map(entry => entry.code)).toEqual(['00456'])
  for (const value of ['00123', ' 00456 ', '', ' '.repeat(5), 'x'.repeat(129)]) {
    expect(() => scanProductCode(draft, value)).toThrow()
  }
})

test('Una fila secundaria vacía conserva el tipo y el identificador elegidos', () => {
  const draft = createProductDraft()
  draft.mainCode = '999'
  draft.codes.push({ id: 'row', type: 'BARCODE_PROVIDER', code: '' })
  expect(scanProductCode(draft, '008')).toEqual({ codes: [{ id: 'row', type: 'BARCODE_PROVIDER', code: '008' }] })
})
