import { describe, expect, test } from 'bun:test'
import { classifyQuery } from '../../src/lib/thunder/query'
import { normalizeSaleExpression, suggestCommands } from '../../src/lib/thunder/commands'
import { searchThunder } from '../../src/lib/thunder/search'
import type { ThunderSection } from '../../src/lib/thunder/types'
import { applyLineFormula, previewLineFormula } from '../../src/lib/sales/lineFormula'
import type { ThunderQuery } from '../../src/lib/thunder/query'

const expression = 'compra * 1.22 * 1.3'

describe('Intérprete de Thunder', () => {
  test('distintas frases producen la misma intención y argumentos', () => {
    for (const phrase of [
      `precio de venta = ${expression}`,
      `actualizar todos los precios en base a: ${expression}`,
      'actualizar los precios en base al precio de compra * 1.22 * 1.3',
      'Recalcula los precios según costo * 1.22 * 1.3',
      'Quiero que el precio de venta sea precio de compra × 1.22 × 1.3',
      'Por favor, cambia los precios en función del costo * 1.22 * 1.3',
      'VENTA= COMPRA * 1.22 * 1.3'
    ]) {
      expect(classifyQuery(phrase)).toEqual({ kind: 'price-formula', expression })
    }
  })
  test('convierte aumentos y rebajas a fórmulas del precio vigente', () => {
    expect(classifyQuery('subir los precios un 10%')).toEqual({ kind: 'price-formula', expression: 'venta * (1 + 10 / 100)' })
    expect(classifyQuery('baja precios en un 2,5%')).toEqual({ kind: 'price-formula', expression: 'venta * (1 - 2.5 / 100)' })
  })
  test('unifica expresiones de cantidad', () => {
    const expected: ThunderQuery = { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 2' }
    for (const phrase of ['duplicar cantidades', 'duplica las cantidades', 'cantidad = cantidad * 2', 'multiplicar cantidades por 2']) {
      expect(classifyQuery(phrase)).toEqual(expected)
    }
    expect(classifyQuery('establecer cantidades a 1,5')).toEqual({ kind: 'line-formula', field: 'quantity', expression: '1.5' })
  })
  test('unifica descuentos individuales', () => {
    const expected: ThunderQuery = { kind: 'line-formula', field: 'discount', expression: '10' }
    for (const phrase of ['descuento por artículo del 10%', 'descuento = 10%', 'aplicar un descuento del 10% a todos los artículos']) {
      expect(classifyQuery(phrase)).toEqual(expected)
    }
    expect(classifyQuery('quitar descuentos individuales')).toEqual({ kind: 'line-formula', field: 'discount', expression: '0' })
  })
  test('no confunde un descuento general ambiguo con uno individual', () => {
    expect(classifyQuery('aplicar descuento del 10%').kind).toBe('command-error')
    expect(classifyQuery('descuento general = 10%').kind).toBe('search')
  })
  test('no convierte búsquedas o negaciones en comandos', () => {
    for (const phrase of ['no aumentar precios un 10%', 'cómo actualizar precios', 'actualizar precios antiguos', 'precio de venta Ryzen', 'buscar: duplicar cantidades', 'Ryzen 5 5600', '123456']) {
      expect(classifyQuery(phrase).kind).toBe('search')
    }
  })
  test('preserva separadores de argumentos en expresiones matemáticas', () => {
    expect(normalizeSaleExpression('max(compra, venta)')).toBe('max(compra, venta)')
    expect(normalizeSaleExpression('precio de venta × 1.1')).toBe('venta * 1.1')
  })
  test('comandos completos, ayuda y errores ambiguos no consultan el catálogo', async () => {
    let requests = 0
    const sections: ThunderSection[] = []
    const dependencies = { calculate: () => '4', searchNavigation: async () => { requests++; return [] }, searchProducts: async () => { requests++; return [] }, inSale: true }
    for (const text of ['duplicar cantidades', 'precio de venta = compra * 2', 'descuento por artículo del 10%', 'comandos', 'aplicar descuento del 10%']) {
      await searchThunder(text, dependencies, new AbortController().signal, section => sections.push(section))
    }
    expect(requests).toBe(0)
    expect(sections.map(section => section.source)).toEqual(['line-formula', 'price-formula', 'line-formula', 'commands', 'commands'])
    expect(sections[3].results.map(result => result.id)).toContain('command:price-reset')
    expect(sections[4].status).toBe('error')
  })
  test('las sugerencias por prefijo solo ayudan a completar, no interpretan ni ejecutan', () => {
    expect(suggestCommands('actualizar los pre', true).map(example => example.id)).toEqual(['price'])
    expect(suggestCommands('actualizar los pre', false).length).toBe(0)
    expect(classifyQuery('actualizar los pre').kind).toBe('search')
    expect(suggestCommands('Ryzen', true).length).toBe(0)
  })
  test('ayuda fuera de una venta no ofrece mutaciones locales de una venta', async () => {
    const sections: ThunderSection[] = []
    await searchThunder('comandos', { calculate: () => '4', searchNavigation: async () => [], searchProducts: async () => [] }, new AbortController().signal, section => sections.push(section))
    expect(sections[0].results.length).toBe(1)
  })
})

const lines = [
  { id: 'a', quantity: 1.5, discount: 5, enabled: true, unitPriceAtMoment: 100, product: { id: 'p' } },
  { id: 'b', quantity: 2, discount: 10, enabled: false, unitPriceAtMoment: 200, product: { id: 'q' } }
]

describe('Comandos sobre líneas de venta', () => {
  test('aplica cantidades fraccionarias a las líneas seleccionadas, conserva los otros campos', () => {
    const previews = previewLineFormula(lines, 'quantity', 'cantidad * 2', (_, vars) => String(vars.cantidad * 2))
    const result = applyLineFormula(lines, 'quantity', previews, new Set(['a']))
    expect(result[0]).toEqual({ ...lines[0], quantity: 3 })
    expect(result[0].product).toBe(lines[0].product)
    expect(result[1]).toBe(lines[1])
    expect(lines[0].quantity).toBe(1.5)
  })
  test('aplica descuento individual y no cambia la selección', () => {
    const previews = previewLineFormula(lines, 'discount', '15', () => '15')
    expect(applyLineFormula(lines, 'discount', previews, new Set(['b']))[1]).toEqual({ ...lines[1], discount: 15 })
  })
  test('rechaza cantidades cero, negativas y no finitas', () => {
    for (const result of ['0', '-1', 'Infinity', 'NaN', '', '1e30']) {
      expect(Boolean(previewLineFormula(lines, 'quantity', 'cantidad', () => result)[0].error)).toBe(true)
    }
  })
  test('rechaza descuentos fuera de rango y permite cero', () => {
    for (const result of ['-1', '101', 'Infinity']) {
      expect(Boolean(previewLineFormula(lines, 'discount', 'descuento', () => result)[0].error)).toBe(true)
    }
    expect(previewLineFormula(lines, 'discount', '0', () => '0')[0].next).toBe(0)
  })
  test('una línea inválida o modificada invalida todo el lote seleccionado', () => {
    const previews = previewLineFormula(lines, 'quantity', 'cantidad * 2', (_, vars) => String(vars.cantidad * 2))
    let rejected = false
    try { applyLineFormula([{ ...lines[0], quantity: 9 }, lines[1]], 'quantity', previews, new Set(['a', 'b'])) } catch { rejected = true }
    expect(rejected).toBe(true)
    expect(lines[1].quantity).toBe(2)
  })
})

describe('Intenciones declarativas en español', () => {
  for (const text of ['restablece los precios', 'restablecé todos los precios', 'restaurar el precio de venta', 'quiero recuperar los precios', 'podrías restaurarme los precios', 'volvé a poner los precios originales']) {
    test(text, () => {
      expect(classifyQuery(text)).toEqual({ kind: 'price-formula', expression: 'original' })
    })
  }

  test('preserva fórmulas y porcentajes con voseo', () => {
    expect(classifyQuery('subime los precios un 15%')).toEqual({ kind: 'price-formula', expression: 'venta * (1 + 15 / 100)' })
    expect(classifyQuery('recalculame todos los precios en base a: Max(A, B) × 2')).toEqual({ kind: 'price-formula', expression: 'max(a, b) * 2' })
    expect(classifyQuery('duplicame las cantidades')).toEqual({ kind: 'line-formula', field: 'quantity', expression: 'cantidad * 2' })
  })

  test('no amplía el alcance de la operación', () => {
    for (const input of ['no restablecer precios', 'buscar: restablece los precios', 'restaura los precios de Samsung', '¿restaurar los precios?', 'restablecer precios un 10%']) {
      expect(classifyQuery(input).kind).toBe('search')
    }
  })

  test('prepara la restauración sin consultar el catálogo', async () => {
    const sections: ThunderSection[] = []
    await searchThunder('restablece los precios', {
      inSale: true, calculate: () => '0', searchProducts: async () => [], searchNavigation: async () => []
    }, new AbortController().signal, section => sections.push(section))
    expect(sections.map(section => section.source)).toEqual(['price-formula'])
    expect(sections[0].results[0]).toMatchObject({ kind: 'price-formula', expression: 'original' })
  })
})
