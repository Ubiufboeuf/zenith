import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { v4 as uuid } from 'uuid'
import { validateImageFiles } from './productImageValidation'

export const CODE_TYPES = [
  { id: 'BARCODE_INTERNAL', label: 'Barra interno' },
  { id: 'BARCODE_PROVIDER', label: 'Barra proveedor' },
  { id: 'QR_INTERNAL', label: 'QR interno' }
] as const

export interface DraftCode {
  id: string
  code: string
  type: typeof CODE_TYPES[number]['id']
}

export interface DraftImage {
  id: string
  file: File
}

export interface ProductDraft {
  id: string
  title: string
  subtitle: string
  brand: string
  provider: string
  category: string
  stock: string
  costPrice: string
  costCurrency: string
  salePrice: string
  saleCurrency: string
  mainCode: string
  codes: DraftCode[]
  images: DraftImage[]
}

export type DraftField = Exclude<keyof ProductDraft, 'id' | 'codes' | 'images'>
export type DraftErrors = Partial<Record<DraftField | 'codes' | 'images', string>>

export function createProductDraft (): ProductDraft {
  return {
    id: uuid(),
    title: '', subtitle: '', brand: '', provider: '', category: '',
    stock: '0', costPrice: '', salePrice: '',
    costCurrency: DEFAULT_CURRENCY, saleCurrency: DEFAULT_CURRENCY,
    mainCode: '', codes: [], images: []
  }
}

export function duplicateProductDraft (draft: ProductDraft): ProductDraft {
  return {
    ...draft,
    id: uuid(),
    codes: draft.codes.map((code) => ({ ...code, id: uuid() })),
    images: draft.images.map((image) => ({ ...image, id: uuid() }))
  }
}

export function isEmptyDraft (draft: ProductDraft): boolean {
  return ![draft.title, draft.subtitle, draft.brand, draft.provider, draft.category, draft.costPrice, draft.salePrice, draft.mainCode].some((value) => value.trim()) &&
    draft.stock === '0' && draft.costCurrency === DEFAULT_CURRENCY && draft.saleCurrency === DEFAULT_CURRENCY &&
    draft.codes.length === 0 && draft.images.length === 0
}

export function validateProductDraft (draft: ProductDraft): DraftErrors {
  const errors: DraftErrors = {}
  if (!draft.title.trim()) errors.title = 'Ingresa un título'

  for (const field of ['costPrice', 'salePrice'] as const) {
    if (parseProductPrice(draft[field]) === undefined) {
      errors[field] = 'Ingresa un importe válido con hasta dos decimales'
    }
  }

  if (!/^-?\d+(?:[.,]\d+)?$/.test(draft.stock.trim()) || !Number.isFinite(Number(draft.stock.replace(',', '.')))) errors.stock = 'Ingresa una cantidad válida'
  if (!CURRENCIES.some((currency) => currency === draft.costCurrency)) errors.costCurrency = 'Moneda inválida'
  if (!CURRENCIES.some((currency) => currency === draft.saleCurrency)) errors.saleCurrency = 'Moneda inválida'

  const codes = draft.codes.map(({ code }) => code.trim())
  const mainCode = draft.mainCode.trim()
  if (mainCode && codes.includes(mainCode)) errors.mainCode = 'El código principal también aparece como secundario'
  if (codes.some((code) => !code)) errors.codes = 'Completa los códigos vacíos'
  else if (new Set(codes).size !== codes.length) errors.codes = 'Hay códigos repetidos'
  else if (draft.codes.some(({ type }) => !CODE_TYPES.some((item) => item.id === type))) errors.codes = 'Hay tipos de código inválidos'
  
  const imageError = validateImageFiles(draft.images.map(({ file }) => file))
  if (imageError) errors.images = imageError

  return errors
}

export function getBatchErrors (drafts: ProductDraft[]): Map<string, DraftErrors> {
  return new Map(drafts.map((draft) => [draft.id, validateProductDraft(draft)]))
}

export function parseProductPrice (value: string): number | undefined {
  const normalized = value.trim().replace(',', '.')

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return

  const [integer = '0', decimal = ''] = normalized.split('.')
  const amount = BigInt(integer) * 100n + BigInt(decimal.padEnd(2, '0'))

  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) return

  return Number(amount)
}

export function getProductPayload (draft: ProductDraft) {
  if (Object.keys(validateProductDraft(draft)).length) {
    throw new Error('El producto contiene campos inválidos')
  }

  return {
    id: draft.id,
    title: draft.title.trim(),
    subtitle: draft.subtitle.trim(),
    brand: draft.brand.trim(),
    provider: draft.provider.trim(),
    category: draft.category.trim(),
    stock: Number(draft.stock.trim().replace(',', '.')),
    costPrice: parseProductPrice(draft.costPrice)!,
    costCurrency: draft.costCurrency,
    salePrice: parseProductPrice(draft.salePrice)!,
    saleCurrency: draft.saleCurrency,
    // Adaptador temporal al contrato existente de Aegis.
    codes: [
      ...(draft.mainCode.trim() ? [{ code: draft.mainCode.trim(), type: 'BARCODE_INTERNAL' as const, isMain: true }] : []),
      ...draft.codes.map(({ code, type }) => ({ code: code.trim(), type, isMain: false }))
    ]
  }
}

export type ProductCreationPayload = ReturnType<typeof getProductPayload>
