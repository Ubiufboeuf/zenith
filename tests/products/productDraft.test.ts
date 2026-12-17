import { describe, expect, test } from 'bun:test'
import { createProductDraft, duplicateProductDraft, getBatchErrors, getProductPayload, isEmptyDraft, parseProductPrice, validateProductDraft } from '@/lib/products/productDraft'
import { draftsFromRows, parseDelimited } from '@/lib/products/productImport'

describe('Borradores de productos', () => {
  test('ignora borradores vacíos', () => {
    expect(isEmptyDraft(createProductDraft())).toBe(true)
  })

  test('permite stock fraccionario y precios en cero', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1,25', stock: '0,5', mainCode: '001' }
    expect(validateProductDraft(draft)).toEqual({})
  })

  test('rechaza precios vacíos, negativos y con más de dos decimales', () => {
    for (const value of ['', '-1', '0.001']) {
      const draft = { ...createProductDraft(), title: 'Artículo', costPrice: value, salePrice: '1' }
      expect(validateProductDraft(draft).costPrice).toBeDefined()
    }
  })

  test('permite códigos compartidos entre productos', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1', mainCode: '001', codes: [{ id: 'code', code: '002', type: 'BARCODE_INTERNAL' as const }] }
    const duplicate = duplicateProductDraft(draft)
    expect(duplicate.id).not.toBe(draft.id)
    expect(duplicate.codes[0].id).not.toBe(draft.codes[0].id)
    expect(getBatchErrors([draft, duplicate]).get(duplicate.id)).toEqual({})
  })

  test('distingue el principal de los secundarios en el payload', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0,29', salePrice: '1,25', mainCode: ' 001 ', codes: [{ id: 'local', code: ' 002 ', type: 'BARCODE_PROVIDER' as const }] }
    const payload = getProductPayload(draft)
    expect(payload.costPrice).toBe(29)
    expect(payload.salePrice).toBe(125)
    expect(payload.codes).toEqual([
      { code: '001', type: 'MAIN', isMain: true },
      { code: '002', type: 'BARCODE_PROVIDER', isMain: false }
    ])
  })

  test('rechaza productos sin código principal', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1' }

    expect(validateProductDraft(draft).mainCode).toBeDefined()
    expect(() => getProductPayload(draft)).toThrow()
  })

  test('rechaza principales compuestos únicamente por espacios', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1', mainCode: '   ' }

    expect(validateProductDraft(draft).mainCode).toBeDefined()
    expect(() => getProductPayload(draft)).toThrow()
  })

  test('rechaza secundarios sin principal', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1', codes: [{ id: 'local', code: '002', type: 'QR_INTERNAL' as const }] }

    expect(validateProductDraft(draft).mainCode).toBeDefined()
    expect(() => getProductPayload(draft)).toThrow()
  })

  test('rechaza duplicados entre principal y secundarios', () => {
    const draft = { ...createProductDraft(), title: 'Artículo', costPrice: '0', salePrice: '1', mainCode: '001', codes: [{ id: 'local', code: ' 001 ', type: 'BARCODE_PROVIDER' as const }] }
    expect(validateProductDraft(draft).mainCode).toBeDefined()
    expect(() => getProductPayload(draft)).toThrow()
  })

  test('convierte precios exactamente y limita enteros seguros', () => {
    expect(parseProductPrice('0,29')).toBe(29)
    expect(parseProductPrice('90071992547409.91')).toBe(Number.MAX_SAFE_INTEGER)
    expect(parseProductPrice('90071992547409.92')).toBeUndefined()
  })

  test('un código principal por sí solo activa la fila', () => {
    expect(isEmptyDraft({ ...createProductDraft(), mainCode: '001' })).toBe(false)
  })
})

describe('Importación de productos', () => {
  test('respeta comillas y separadores dentro de celdas', () => {
    expect(parseDelimited('Título;Código\r\n"A;B";001')).toEqual([['Título', 'Código'], ['A;B', '001']])
  })

  test('importa columnas por nombre y conserva ceros iniciales del CSV', () => {
    const [draft] = draftsFromRows(parseDelimited('Código;Nombre;Costo;Moneda costo\n001;Prueba;2,50;usd'))
    expect(draft.title).toBe('Prueba')
    expect(draft.mainCode).toBe('001')
    expect(draft.codes).toEqual([])
    expect(draft.costPrice).toBe('2,50')
    expect(draft.costCurrency).toBe('USD')
  })

  test('rechaza una importación sin columna de título', () => {
    expect(() => draftsFromRows([['Costo'], ['2']])).toThrow()
  })
})
