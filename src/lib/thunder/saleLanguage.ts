import { spanish } from '@mangufaf/thunder/es'
import type { SaleCommand } from './commands'

const prices = ['precio', 'precio de venta', 'precio unitario', 'importe unitario', 'valor unitario', 'precio actual']
export const vocabulary = {
  reset: ['restablecer', 'restaurar', 'recuperar', 'reiniciar', 'resetear', 'reponer', 'revertir'],
  increase: ['aumentar', 'subir', 'incrementar', 'elevar', 'encarecer'],
  decrease: ['bajar', 'reducir', 'disminuir', 'rebajar', 'abaratar'],
  price: ['actualizar', 'cambiar', 'modificar', 'recalcular', 'establecer', 'ajustar', 'fijar', 'asignar', 'definir'],
  clear: ['quitar', 'eliminar', 'borrar', 'retirar', 'anular', 'resetear'],
  double: ['duplicar', 'doblar'],
  triple: ['triplicar'],
  quadruple: ['cuadruplicar']
}
const quantities = ['cantidad', 'unidad', 'cantidad de cada artículo']
const discounts = ['descuento individual', 'descuento por artículo', 'descuento por línea']

const reset = {
  id: 'price-reset',
  verbs: vocabulary.reset,
  targets: [...prices, 'precio original', 'precio de catálogo'],
  aliases: ['volver al precio original', 'volver a los precios originales', 'vuelve a los precios originales', 'volvé a los precios originales', 'volvé a poner los precios originales', 'volver a poner los precios originales', 'poner los precios originales', 'restablecer los precios a los originales', 'volver al precio de catálogo', 'volver a los precios de catálogo', 'volver a los precios iniciales', 'recuperar los precios iniciales', 'dejar los precios originales', 'revierte los precios', 'repon los precios originales', 'devolve los precios originales'],
  title: 'Restablecer precios de la venta',
  query: 'restablecer precios',
  saleOnly: true,
  result: { kind: 'price-formula', expression: 'original' }
} as const

export const resetExample = {
  id: reset.id, title: reset.title, query: reset.query, saleOnly: true,
  aliases: [...reset.verbs.map(verb => verb + ' precios'), ...reset.aliases]
}

const language = spanish([
  reset,
  { id: 'double', verbs: vocabulary.double, targets: quantities, result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 2' } },
  { id: 'triple', verbs: vocabulary.triple, targets: quantities, result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 3' } },
  { id: 'quadruple', verbs: vocabulary.quadruple, targets: quantities, result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad * 4' } },
  { id: 'half', verbs: ['partir'], targets: ['cantidad a la mitad'], aliases: ['reducir cantidades a la mitad', 'reduce las cantidades a la mitad', 'reducí las cantidades a la mitad', 'dividir cantidades entre dos', 'dividir las cantidades por dos', 'dejar las cantidades a la mitad'], result: { kind: 'line-formula', field: 'quantity', expression: 'cantidad / 2' } },
  { id: 'clear', verbs: vocabulary.clear, targets: discounts, result: { kind: 'line-formula', field: 'discount', expression: '0' } },
  { id: 'increase', verbs: vocabulary.increase, targets: prices, argument: 'percent' },
  { id: 'decrease', verbs: vocabulary.decrease, targets: prices, argument: 'percent' },
  { id: 'price', verbs: vocabulary.price, targets: prices, argument: 'expression' }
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
