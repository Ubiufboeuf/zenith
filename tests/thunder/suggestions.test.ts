import { expect, test } from 'bun:test'
import { searchThunder } from '../../src/lib/thunder/search'
import type { ThunderSection } from '../../src/lib/thunder/types'

async function suggestions (text: string, inSale = true) {
  const sections: ThunderSection[] = []
  await searchThunder(text, {
    inSale, remoteDelay: 0, searchProducts: async () => [], searchNavigation: async () => [], calculate: () => '0'
  }, new AbortController().signal, section => sections.push(section))
  expect(sections.some(section => section.source === 'products' && section.status === 'ready')).toBe(true)
  expect(sections.some(section => section.source === 'navigation' && section.status === 'ready')).toBe(true)
  const commands = sections.filter(section => section.source === 'commands')
  expect(commands.every(section => section.status === 'ready')).toBe(true)
  return commands.flatMap(section => section.results.map(result => {
    if (result.kind !== 'command-example') throw Error('Una sugerencia no debe ejecutar una operación')
    return result.query
  }))
}

for (const [text, expected] of [
  ['actualziar precios', 'precio de venta = compra * 1.22 * 1.3'],
  ['recalculame todos los precios en base a: Max(A, B) × 2', 'precio de venta = Max(A, B) × 2'],
  ['bajar', 'bajar precios un 10%'],
  ['bajar presios un 2,5%', 'bajar precios un 2,5%'],
  ['aumentar presios un 15%', 'aumentar precios un 15%'],
  ['triplicar', 'triplicar cantidades'],
  ['dupicar cantidades', 'duplicar cantidades'],
  ['quitar desc', 'quitar descuentos individuales']
] as const) {
  test(text, async () => expect(await suggestions(text)).toEqual([expected]))
}

for (const input of ['buscar: actualziar precios', 'no subir precios', 'cómo duplicar cantidades', 'precios', 'Ryzen 5 5600']) {
  test(input, async () => expect(await suggestions(input)).toEqual([]))
}

test('omite acciones de venta fuera del editor', async () => {
  expect(await suggestions('actualziar precios', false)).toEqual([])
})
