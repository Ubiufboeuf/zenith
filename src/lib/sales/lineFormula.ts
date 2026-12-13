import type { LineField } from '../thunder/commands'

interface SaleLine {
  id: string
  quantity: number
  discount: number
}

export interface LineFormulaPreview {
  id: string
  previous: number
  next?: number
  error?: string
}

function isValidValue (field: LineField, value: number): boolean {
  if (!Number.isFinite(value)) return false
  if (field === 'discount') return value >= 0 && value <= 100
  return value > 0 && value <= Number.MAX_SAFE_INTEGER
}

export function previewLineFormula (
  lines: SaleLine[],
  field: LineField,
  expression: string,
  calculate: (expression: string, variables: Record<string, number>) => string
): LineFormulaPreview[] {
  return lines.map(line => {
    const previous = line[field]
    try {
      if (!expression.trim()) throw new Error('Escribe una expresión')
      const result = calculate(expression, { cantidad: line.quantity, descuento: line.discount })
      const next = Number(result)
      if (!result.trim() || !isValidValue(field, next)) throw new Error('Valor inválido')
      return { id: line.id, previous, next }
    } catch {
      return { id: line.id, previous, error: field === 'discount' ? 'El descuento debe estar entre 0 y 100 %' : 'La cantidad debe ser positiva y finita' }
    }
  })
}

export function applyLineFormula<T extends SaleLine> (
  lines: T[], field: LineField, previews: LineFormulaPreview[], selected: ReadonlySet<string>
): T[] {
  const changes = new Map(previews.filter(row => selected.has(row.id)).map(row => [row.id, row]))
  if (changes.size !== selected.size) throw new Error('La selección cambió')

  for (const row of changes.values()) {
    const line = lines.find(item => item.id === row.id)
    if (!line || line[field] !== row.previous || row.next === undefined || row.error || !isValidValue(field, row.next)) {
      throw new Error('La vista previa ya no es válida')
    }
  }

  return lines.map(line => {
    const change = changes.get(line.id)
    if (!change || change.next === undefined || change.next === line[field]) return line
    return { ...line, [field]: change.next }
  })
}
