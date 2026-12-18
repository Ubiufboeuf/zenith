import { spanish } from '@mangufaf/thunder/es'
import type { SaleCommand } from './commands'

const prices = ['precio', 'precio de venta', 'precio unitario']
const reset = {
  id: 'price-reset',
  verbs: ['restablecer', 'restaurar', 'recuperar', 'reiniciar', 'resetear'],
  targets: [...prices, 'precio original', 'precio de catálogo'],
  aliases: ['volver al precio original', 'volver a los precios originales', 'vuelve a los precios originales', 'volvé a los precios originales', 'volvé a poner los precios originales', 'volver a poner los precios originales', 'poner los precios originales', 'restablecer los precios a los originales'],
  title: 'Restablecer precios de la venta',
  query: 'restablecer precios',
  saleOnly: true,
  result: { kind: 'price-formula', expression: 'original' }
} as const

export const resetExample = {
  id: reset.id, title: reset.title, query: reset.query, saleOnly: true,
  aliases: reset.verbs.map(verb => verb + ' precios')
}

const language = spanish([
  reset,
  { id: 'double', verbs: ['duplicar'], targets: ['cantidad'], result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 2' } },
  { id: 'triple', verbs: ['triplicar'], targets: ['cantidad'], result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 3' } },
  { id: 'clear', verbs: ['quitar', 'eliminar'], targets: ['descuento individual', 'descuento por artículo', 'descuento por línea'], result: { kind: 'line-formula', field: 'discount', expression: '0' } },
  { id: 'increase', verbs: ['aumentar', 'subir', 'incrementar'], targets: prices, argument: 'percent' },
  { id: 'decrease', verbs: ['bajar', 'reducir', 'disminuir'], targets: prices, argument: 'percent' },
  { id: 'price', verbs: ['actualizar', 'cambiar', 'modificar', 'recalcular', 'establecer', 'ajustar'], targets: prices, argument: 'expression' }
])

export function matchSale (input: string, normalize: (expression: string) => string): SaleCommand | undefined {
  const hit = language.match(input)
  if (!hit) return
  if ('result' in hit.action && hit.action.result) return { ...hit.action.result }
  if (hit.action.id === 'price' && hit.expression) {
    return { kind: 'price-formula', expression: normalize(hit.expression).replace(/^venta\s*=\s*/, '') }
  }
  if (hit.percent) {
    const operator = hit.action.id === 'increase' ? '+' : '-'
    return { kind: 'price-formula', expression: `venta * (1 ${operator} ${hit.percent.replace(',', '.')} / 100)` }
  }
}
