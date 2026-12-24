import { splitSpanish } from '@mangufaf/thunder/es'
import { resetExample, vocabulary } from './saleLanguage'
import { createThunder } from '@mangufaf/thunder'
import { normalizeCommandText, suggestCommands } from './commands'
import type { CommandExample } from './commands'

// Cada dirección y multiplicador tiene su propia sugerencia.
const actions = [
  { ...resetExample, phrases: resetExample.aliases },
  { id: 'price-update', phrases: [...vocabulary.price.map(verb => verb + ' precios'), 'recalcula precios'], title: 'Actualizar precios', query: 'precio de venta = compra * 1.22 * 1.3' },
  { id: 'price-increase', phrases: vocabulary.increase.map(verb => verb + ' precios'), title: 'Aumentar precios', query: 'aumentar precios un 10%' },
  { id: 'price-decrease', phrases: vocabulary.decrease.map(verb => verb + ' precios'), title: 'Reducir precios', query: 'bajar precios un 10%' },
  { id: 'quantity-double', phrases: [...vocabulary.double.map(verb => verb + ' cantidades'), 'duplica cantidades'], title: 'Duplicar cantidades', query: 'duplicar cantidades' },
  { id: 'quantity-triple', phrases: ['triplicar cantidades', 'triplica cantidades'], title: 'Triplicar cantidades', query: 'triplicar cantidades' },
  { id: 'quantity-quadruple', phrases: ['cuadruplicar cantidades', 'cuadruplica cantidades'], title: 'Cuadruplicar cantidades', query: 'cuadruplicar cantidades' },
  { id: 'quantity-half', phrases: ['reducir cantidades a la mitad', 'dividir cantidades entre dos'], title: 'Reducir cantidades a la mitad', query: 'reducir cantidades a la mitad' },
  { id: 'discount-item', phrases: ['aplicar descuento por articulo', 'descuento por articulo', 'aplicar descuento individual'], title: 'Aplicar descuento individual', query: 'descuento por artículo del 10%' },
  { id: 'discount-clear', phrases: vocabulary.clear.map(verb => verb + ' descuentos individuales'), title: 'Quitar descuentos individuales', query: 'quitar descuentos individuales' }
]

const engine = createThunder({ actions, normalize: normalizeCommandText })

export async function findSuggestions (input: string, inSale: boolean, signal: AbortSignal): Promise<CommandExample[]> {
  const parsed = splitSpanish(input)
  if (!parsed || input.trim().length < 3) return []
  const prefix = suggestCommands(input, inSale)
  if (!inSale) return prefix
  const { text: head, expression: parts, percent } = parsed
  if (!parts && !percent) {
    const matches = actions.filter(action => action.phrases.some(phrase => phrase.startsWith(head)))
    if (matches.length) return matches.map(({ id, title, query }) => ({ id, title, query, saleOnly: true }))
  }
  if (!head.includes(' ')) return prefix
  const result = await engine.query(head, { signal })
  if (!result.action) return parts || percent ? [] : prefix
  const { id, title, query } = result.action
  let completion = query
  if (parts) {
    if (id !== 'price-update') return []
    completion = 'precio de venta = ' + parts
  } else if (percent) {
    if (!['price-increase', 'price-decrease', 'discount-item'].includes(id)) return []
    completion = query.replace('10%', percent + '%')
  } else if (/[\d%=]/.test(input)) return []
  return [{ id, title, query: completion, saleOnly: true }]
}
