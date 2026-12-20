import { v4 } from 'uuid'
import type { ProductDraft } from './productDraft'

export function scanProductCode (draft: ProductDraft, value: string): Partial<ProductDraft> {
  const code = value.trim()
  if (!code || code.length > 128) throw new Error('Código inválido.')
  const main = draft.mainCode.trim()
  if (main === code || draft.codes.some(item => item.code.trim() === code)) {
    throw new Error('Este código ya está en el producto.')
  }
  if (!main) return { mainCode: code }
  const empty = draft.codes.find(item => !item.code.trim())
  if (empty) return { codes: draft.codes.map(item => item === empty ? { ...item, code } : item) }
  return { codes: [...draft.codes, { id: v4(), type: 'BARCODE_INTERNAL', code }] }
}
