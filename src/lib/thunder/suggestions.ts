import { createThunder } from '@mangufaf/thunder'
import { normalizeCommandText, suggestCommands } from './commands'
import type { CommandExample } from './commands'

// Cada dirección y multiplicador tiene su propia sugerencia.
const actions = [
  { id: 'price-update', phrases: ['actualizar precios', 'recalcular precios', 'recalcula precios', 'cambiar precios'], title: 'Actualizar precios', query: 'precio de venta = compra * 1.22 * 1.3' },
  { id: 'price-increase', phrases: ['aumentar precios', 'subir precios', 'incrementar precios'], title: 'Aumentar precios', query: 'aumentar precios un 10%' },
  { id: 'price-decrease', phrases: ['bajar precios', 'reducir precios', 'disminuir precios'], title: 'Reducir precios', query: 'bajar precios un 10%' },
  { id: 'quantity-double', phrases: ['duplicar cantidades', 'duplica cantidades'], title: 'Duplicar cantidades', query: 'duplicar cantidades' },
  { id: 'quantity-triple', phrases: ['triplicar cantidades', 'triplica cantidades'], title: 'Triplicar cantidades', query: 'triplicar cantidades' },
  { id: 'discount-item', phrases: ['aplicar descuento por articulo', 'descuento por articulo', 'aplicar descuento individual'], title: 'Aplicar descuento individual', query: 'descuento por artículo del 10%' },
  { id: 'discount-clear', phrases: ['quitar descuentos individuales', 'eliminar descuentos individuales'], title: 'Quitar descuentos individuales', query: 'quitar descuentos individuales' }
]

const engine = createThunder({ actions, normalize: normalizeCommandText })

export async function findSuggestions (input: string, inSale: boolean, signal: AbortSignal): Promise<CommandExample[]> {
  const text = normalizeCommandText(input)
  if (text.length < 3 || /^buscar\s*:|[¿?]|\b(?:no|nunca|sin|si|como)\b/.test(text)) return []
  const prefix = suggestCommands(input, inSale)
  if (!inSale) return prefix

  // Separar antes de normalizar para conservar la expresión original.
  const parts = /^(.+?)(?:\s+en base a\b\s*:?\s*|\s*=\s*|\s+seg[uú]n\s+)(.+)$/iu.exec(input)
  const percent = /^(.+?)\s+(?:(?:en|del|de)\s+)?(?:un\s+)?(\d+(?:[.,]\d+)?)\s*%$/i.exec(input)
  const head = normalizeCommandText(parts?.[1] ?? percent?.[1] ?? input)
    .replace(/^por favor,? /, '').replace(/\b(?:todos los|las|los)\s+/g, '')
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
    completion = 'precio de venta = ' + parts[2]
  } else if (percent) {
    if (!['price-increase', 'price-decrease', 'discount-item'].includes(id)) return []
    completion = query.replace('10%', percent[2] + '%')
  } else if (/[\d%=]/.test(input)) return []
  return [{ id, title, query: completion, saleOnly: true }]
}
