import { v4 } from 'uuid'
import type { ProductDraft, DraftCode } from './productDraft'

export function scanProductCode (draft: ProductDraft, value: string, target: DraftCode['type'] | 'MAIN'): Partial<ProductDraft> {
  const code = value.trim()
  if (!code || code.length > 128) throw new Error('Código inválido.')
  const main = draft.mainCode.trim()
  if (main === code || draft.codes.some(item => item.code.trim() === code)) {
    throw new Error('Este código ya está en el producto.')
  }
  if (!target) throw new Error('Elegí un destino para el código.')
  if (target === 'MAIN') {
    if (main) throw new Error('Ya hay un principal. Elegí un tipo secundario.')
    return { mainCode: code }
  }
  const empty = draft.codes.find(item => !item.code.trim() && item.type === target)
  if (empty) return { codes: draft.codes.map(item => item === empty ? { ...item, code } : item) }
  return { codes: [...draft.codes, { id: v4(), type: target, code }] }
}
