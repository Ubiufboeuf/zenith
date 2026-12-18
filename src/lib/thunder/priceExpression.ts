import { functions, DEFAULT_VARS } from '@mangufaf/zalk'
import { normalizeSaleExpression } from './commands'

// La sintaxis comercial solo se traduce en fórmulas de precio.
// Los literales numéricos conservan sus operadores aritméticos.
export function compilePriceExpression (input: string): string {
  const text = normalizeSaleExpression(input)
    .replace(/^venta\s*=\s*/, '')
    .replace(/\bsin (?:el )?iva\b/g, '/ iva')
    .replace(/\bcon (?:el )?iva\b/g, '* iva')
    .replace(/\+\s*(?:el )?iva\b/g, '* iva')
    .replace(/-\s*(?:el )?iva\b/g, '/ iva')
    .replace(/(?:\+|\*)\s*(?:una )?ganancia (?:de |del )?(\d+(?:[.,]\d+)?)\s*(%)?/g,
      (_, amount: string, percent: string | undefined) => {
        const number = amount.replace(',', '.')
        return percent ? '* (1 + ' + number + ' / 100)' : '* ' + number
      })
    .trim()

  if (!text || /[=]|[+*/^,.-]$|^[*/^]|[+*/^,-]\s*[*/^,)]|\(\s*\)/.test(text)) {
    throw new Error('Fórmula incompleta')
  }
  for (const match of text.matchAll(/[a-z_][a-z_0-9]*/g)) {
    const name = match[0]
    if (['original', 'venta', 'compra', 'iva'].includes(name)) continue
    if (Object.hasOwn(DEFAULT_VARS, name.toUpperCase())) continue
    if (Object.hasOwn(functions, name) && text.slice(match.index + name.length).trimStart().startsWith('(')) continue
    throw new Error('Variable desconocida: ' + name)
  }

  let depth = 0
  for (const char of text) {
    if (char === '(') depth++
    if (char === ')' && --depth < 0) throw new Error('Paréntesis inválidos')
  }
  if (depth) throw new Error('Paréntesis incompletos')
  return text.replace(/\b[a-z_][a-z_0-9]*\b/g, name => Object.hasOwn(DEFAULT_VARS, name.toUpperCase()) ? name.toUpperCase() : name)
}
