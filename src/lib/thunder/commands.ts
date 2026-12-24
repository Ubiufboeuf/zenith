import { matchSale, resetExample, vocabulary } from './saleLanguage'

// El intérprete reconoce intenciones completas. Una coincidencia de búsqueda
// (incluso fuzzy) nunca es suficiente para modificar una venta.
export type LineField = 'quantity' | 'discount'

export type SaleCommand =
  | { kind: 'price-formula'; expression: string }
  | { kind: 'line-formula'; field: LineField; expression: string }

export interface CommandExample {
  id: string
  title: string
  query: string
  saleOnly: boolean
  aliases?: string[]
}

export const commandExamples: CommandExample[] = [
  { id: 'price', title: 'Actualizar precios de esta venta', query: 'precio de venta = compra * 1.22 * 1.3', saleOnly: true, aliases: [...vocabulary.price.map(verb => verb + ' precios'), 'actualizar precios', 'actualizar los precios', 'actualizar todos los precios', 'recalcular precios', 'cambiar precios', 'precio unitario', 'venta ='] },
  resetExample,
  { id: 'price-percent', title: 'Aumentar precios un porcentaje', query: 'aumentar precios un 10%', saleOnly: true, aliases: [...vocabulary.increase, ...vocabulary.decrease].map(verb => verb + ' precios') },
  { id: 'discount', title: 'Aplicar descuento a los artículos', query: 'descuento por artículo del 10%', saleOnly: true, aliases: ['aplicar descuento', ...vocabulary.clear.map(verb => verb + ' descuentos individuales'), 'descuento =', 'aplicar rebaja a cada articulo', 'aplicar bonificacion a cada articulo'] },
  { id: 'quantity', title: 'Modificar cantidades', query: 'duplicar cantidades', saleOnly: true, aliases: [...vocabulary.double.map(verb => verb + ' cantidades'), 'triplicar cantidades', 'multiplicar cantidades', 'cantidad =', 'establecer cantidades'] },
  { id: 'quantity-quadruple', title: 'Cuadruplicar cantidades', query: 'cuadruplicar cantidades', saleOnly: true },
  { id: 'quantity-half', title: 'Reducir cantidades a la mitad', query: 'reducir cantidades a la mitad', saleOnly: true, aliases: ['dividir las cantidades por dos'] },
  { id: 'quantity-add', title: 'Sumar unidades por artículo', query: 'sumar 1 unidad a cada artículo', saleOnly: true, aliases: ['sumar unidades', 'agregar unidades'] },
  { id: 'quantity-subtract', title: 'Restar unidades por artículo', query: 'restar 1 unidad de cada artículo', saleOnly: true, aliases: ['restar unidades', 'quitar unidades'] },
  { id: 'calc', title: 'Calcular una expresión', query: '2+2', saleOnly: false, aliases: ['calculadora', 'calcular'] }
]

export function normalizeCommandText (text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

// Las sugerencias no son acciones: seleccionarlas solo completa la consulta.
export function suggestCommands (query: string, inSale: boolean): CommandExample[] {
  const text = normalizeCommandText(query)
  return commandExamples.filter(example => {
    if (example.saleOnly && !inSale) return false
    if (!text) return true
    if (text.length < 3) return false
    return [example.query, example.title, ...(example.aliases ?? [])]
      .some(phrase => normalizeCommandText(phrase).startsWith(text))
  })
}

export function normalizeSaleExpression (expression: string): string {
  return normalizeCommandText(expression)
    .replace(/\b(?:el )?(?:precio (?:de )?venta|precio unitario|precio|venta) original\b/g, 'original')
    .replace(/\b(?:el\s+)?(?:precio\s+(?:de\s+)?(?:compra|costo|coste|adquisicion)|(?:costo|coste)(?:\s+unitario)?)\b/g, 'compra')
    .replace(/\b(?:el\s+)?(?:precio\s+(?:de\s+)?venta|precio\s+unitario|importe\s+unitario|valor\s+unitario|precio\s+actual)\b/g, 'venta')
    .replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')
    .replace(/^(-?\d+),(\d+)$/, '$1.$2')
}

function numberLiteral (text: string): string {
  return text.replace(',', '.')
}

// Cada regla devuelve argumentos canónicos, no ejecuta efectos. Se mantienen
// separadas las frases aceptadas de la lógica que aplica una operación.
export function interpretSaleCommand (query: string): SaleCommand | undefined {
  const text = normalizeCommandText(query).replace(/^por favor,? /, '').replace(/^(?:quiero |me gustaria |podrias |podes |puedes )/, '').replace(/,? por favor$/, '')
  if (/[¿?]/.test(query) || /^(?:no|nunca|si|como|buscar)\b/.test(text)) return
  const matched = matchSale(query, normalizeSaleExpression)
  if (matched) return matched
  for (const interpret of [interpretPrice, interpretQuantity, interpretDiscount]) {
    const command = interpret(text)
    if (command) return command
  }
}

function interpretPrice (text: string): SaleCommand | undefined {
  // No interpretar una petición negada o condicional como acción afirmativa.
  // Las expresiones quedan a cargo de Zalk y de la validación de la vista previa.
  const percent = /^(aumentar|aumenta|subir|sube|subi|incrementar|incrementa|elevar|eleva|encarecer|encarece|bajar|baja|reducir|reduce|reduci|rebajar|rebaja|abaratar|abarata|disminuir|disminuye) (?:un )?(\d+(?:[.,]\d+)?) *% (?:a |en )?(?:todos los |los |el )?precios?(?: de venta| unitarios?)?$/.exec(text)
  if (percent) return { kind: 'price-formula', expression: 'venta * (1 ' + (/^(?:baj|reduc|rebaj|abarat|dismin)/.test(percent[1]) ? '-' : '+') + ' ' + numberLiteral(percent[2]) + ' / 100)' }
  const priceAssignment = /^(?:precio(?:s)?(?: de venta| unitarios?| actual(?:es)?)?|venta)\s*=\s*(.*)$/.exec(text)
  const priceVerb = /(?:actualiz(?:ar|a)|cambi(?:ar|a)|modific(?:ar|a)|recalcul(?:ar|a)|calcul(?:ar|a)|establec(?:er|e)|ajust(?:ar|a)|fij(?:ar|a)|asign(?:ar|a)|defin(?:ir|e)|pon(?:er)?)/
  const priceTarget = /(?:(?:todos los|los|el) )?precios?(?: de venta| unitarios?| actuales| de (?:esta|la) venta)?/
  const formulaConnector = /(?:en base (?:al|a)|con base (?:al|a)|a partir (?:del|de)|en funcion (?:del|de)|segun|usando|con(?: la formula)?|a)/
  const instruction = new RegExp(`^${priceVerb.source} ${priceTarget.source} *(?:${formulaConnector.source}(?= |:|$)|=|:) *:? *(.*)$`)
  const priceInstruction = instruction.exec(text)
  const priceWish = /^que (?:el precio de venta sea|los precios sean)\s+(.+)$/.exec(text)
  const price = priceAssignment ?? priceInstruction ?? priceWish
  if (price) return { kind: 'price-formula', expression: normalizeSaleExpression(price[1]).replace(/^venta\s*=\s*/, '') }
}

function interpretQuantity (text: string): SaleCommand | undefined {
  const target = '(?:(?:todas las|las|la) )?(?:cantidades?|unidad(?:es)?)(?: de cada articulo)?'
  const number = '(\\d+(?:[.,]\\d+)?)'
  const adjust = new RegExp('^(sumar|suma|agregar|agrega|anadir|anade|restar|resta|quitar|quita) ' + number + ' unidad(?:es)? (?:a|de) (?:cada articulo|cada linea|todos los articulos)$').exec(text)
  if (adjust) return { kind: 'line-formula', field: 'quantity', expression: 'cantidad ' + (/^(?:rest|quit)/.test(adjust[1]) ? '-' : '+') + ' ' + numberLiteral(adjust[2]) }
  const scale = new RegExp('^(multiplicar|multiplica|dividir|divide) ' + target + ' (?:por|entre) ' + number + '$').exec(text)
  if (scale) return { kind: 'line-formula', field: 'quantity', expression: 'cantidad ' + (scale[1].startsWith('divid') ? '/' : '*') + ' ' + numberLiteral(scale[2]) }
  const percent = new RegExp('^(aumentar|aumenta|incrementar|incrementa|subir|sube|reducir|reduce|bajar|baja|disminuir|disminuye) ' + target + ' (?:en )?(?:un )?' + number + ' *%$').exec(text)
  if (percent) return { kind: 'line-formula', field: 'quantity', expression: 'cantidad * (1 ' + (/^(?:reduc|baj|dismin)/.test(percent[1]) ? '-' : '+') + ' ' + numberLiteral(percent[2]) + ' / 100)' }
  const quantityAssignment = /^cantidad(?:es)?\s*=\s*(.*)$/.exec(text)
  const quantityChange = /^(?:actualizar|actualiza|cambiar|cambia|establecer|establece|poner|pon|pone|ajustar|ajusta|fijar|fija|asignar|asigna|definir|define|dejar|deja)\s+(?:(?:todas las|las|la)\s+)?(?:cantidades?|unidad(?:es)?)\s*(?:(?:a|segun|en base a)(?=\s|:|$)|=|:)\s*:?\s*(.*)$/.exec(text)
  const quantity = quantityAssignment ?? quantityChange
  if (quantity) return { kind: 'line-formula', field: 'quantity', expression: normalizeSaleExpression(quantity[1]) }
}

function interpretDiscount (text: string): SaleCommand | undefined {
  // Exigir alcance por línea: un descuento general es otra operación de negocio.
  const cleared = /^(?:dejar|deja|poner|pon|pone) (?:todos los articulos|todas las lineas|cada articulo|cada linea) sin descuento(?:s)?$/.test(text)
  if (cleared) return { kind: 'line-formula', field: 'discount', expression: '0' }
  const scoped = /^(?:aplicar|aplica|poner|pon|pone|asignar|asigna|dar|da|hacer|hace) (?:un |una )?(?:descuento|rebaja|bonificacion) (?:del? )?(\d+(?:[.,]\d+)?) *% (?:a|en|para) (?:cada articulo|cada linea|todos los articulos|todas las lineas|cada producto|todos los productos)$/.exec(text)
  if (scoped) return { kind: 'line-formula', field: 'discount', expression: numberLiteral(scoped[1]) }
  const discountAssignment = /^descuento(?:s)?(?: por articulo| por linea| individual(?:es)?)?\s*=\s*(.*)$/.exec(text)
  if (discountAssignment) return { kind: 'line-formula', field: 'discount', expression: normalizeSaleExpression(discountAssignment[1]).replace(/^([\d.,]+)\s*%$/, '$1').replace(/^(\d+),(\d+)$/, '$1.$2') }
  const discount = /^(?:aplicar\s+|aplica\s+|poner\s+|pon\s+)?(?:un\s+)?descuento\s+(?:por articulo|por linea|individual)\s+(?:del?\s+)?(\d+(?:[.,]\d+)?)\s*%$/.exec(text)
    ?? /^(?:aplicar|aplica|poner|pon)\s+(?:un\s+)?descuento\s+(?:del?\s+)?(\d+(?:[.,]\d+)?)\s*%\s+a\s+(?:todos\s+)?los\s+articulos$/.exec(text)
  if (discount) return { kind: 'line-formula', field: 'discount', expression: numberLiteral(discount[1]) }
}
