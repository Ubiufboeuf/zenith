import { interpretSaleCommand, normalizeCommandText } from './commands'
import type { SaleCommand } from './commands'

export type ThunderQuery =
  | { kind: 'search'; text: string }
  | { kind: 'calculation'; expression: string }
  | { kind: 'commands' }
  | { kind: 'command-error'; message: string }
  | SaleCommand

export function classifyQuery (query: string): ThunderQuery {
  const text = query.trim()
  const explicitSearch = /^buscar\s*:\s*/i.exec(text)
  if (explicitSearch) return { kind: 'search', text: text.slice(explicitSearch[0].length).trim() }

  if (/^(?:comandos|ayuda|\?)$/.test(normalizeCommandText(text))) return { kind: 'commands' }

  const command = interpretSaleCommand(text)
  if (command) return command

  if (/^(?:(?:aplicar|aplica|poner|pon) )?(?:un )?descuento (?:del? )?\d+(?:[.,]\d+)? *%$/.test(normalizeCommandText(text))) {
    return { kind: 'command-error', message: '¿Descuento general o por artículo? Por ahora usa «descuento por artículo del 10%» para modificar líneas.' }
  }

  // Un número aislado puede ser un código de barras. '=' fuerza la calculadora.
  if (text.startsWith('=')) return { kind: 'calculation', expression: text.slice(1).trim() }

  const arithmetic = /^[\d\s.,()+*/^%−×÷-]+$/.test(text) && /[+*/^%−×÷()-]/.test(text) && /\d/.test(text)
  const mathFunction = /^(?:sqrt|abs|pow|sin|cos|tan|log|ln|exp|round|floor|ceil)\s*\(/i.test(text)
  if (arithmetic || mathFunction) return { kind: 'calculation', expression: text }

  return { kind: 'search', text }
}

export function normalizeExpression (expression: string): string {
  return expression.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')
}
