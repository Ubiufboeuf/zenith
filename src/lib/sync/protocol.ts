import type { ProductWithCodes } from '@/types/products/productTypes'
import type { Sale } from '@/types/sales/saleTypes'
import type { PaymentMethod } from '@/types/filtersTypes'

export const SYNC_RESOURCES = ['products', 'sales'] as const
export type SyncResource = typeof SYNC_RESOURCES[number]

export interface SyncHead {
  version: 1
  epoch: string
  revisions: Record<SyncResource, number>
}
export type SyncedSale = Sale & { paymentMethods: PaymentMethod[] }
export interface SyncValues {
  products: ProductWithCodes
  sales: SyncedSale
}

export interface SyncMeta {
  epoch: string
  cursor: number
  complete: boolean
  updatedAt: number | null
}

export interface SyncPage<R extends SyncResource> {
  version: 1
  resource: R
  epoch: string
  cursor: number
  hasMore: boolean
  changes: { id: string; revision: number; value: SyncValues[R] | null }[]
}

export type SyncResponse<R extends SyncResource> = SyncPage<R> | { version: 1; reset: true; epoch: string }

type RecordValue = Record<string, unknown>
const object = (value: unknown): value is RecordValue => typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (row: RecordValue, keys: string[]) => keys.every(key => typeof row[key] === 'string')
const numbers = (row: RecordValue, keys: string[]) => keys.every(key => typeof row[key] === 'number' && Number.isFinite(row[key]))
const ints = (row: RecordValue, keys: string[]) => keys.every(key => Number.isSafeInteger(row[key]))
const nullableStrings = (row: RecordValue, keys: string[]) => keys.every(key => row[key] === null || typeof row[key] === 'string')
const oneOf = (value: unknown, options: string[]) => typeof value === 'string' && options.includes(value)
const currency = (value: unknown) => oneOf(value, ['UYU', 'USD', 'EUR'])
const uuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const date = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))

function product (row: RecordValue) {
  return strings(row, ['title', 'subtitle', 'provider', 'brand', 'category']) &&
    ints(row, ['costPrice', 'salePrice']) && numbers(row, ['stock']) &&
    currency(row.costCurrency) && currency(row.saleCurrency) &&
    (row.coverImageId === null || uuid(row.coverImageId)) &&
    Array.isArray(row.codes) && row.codes.every(code => object(code) && uuid(code.id) &&
      code.productId === row.id && strings(code, ['code', 'type']) && typeof code.isMain === 'boolean')
}

function sale (row: RecordValue) {
  return date(row.createdAt) && date(row.lastModified) &&
    ints(row, ['total', 'subtotal', 'totalDiscount', 'generalDiscountAmount', 'taxableNet', 'exemptNet', 'ivaAmount']) &&
    numbers(row, ['generalDiscount']) && oneOf(row.generalDiscountType, ['%', '$']) &&
    currency(row.currency) && (row.exchangeRate === null || numbers(row, ['exchangeRate'])) &&
    nullableStrings(row, ['documentSerie', 'documentNumber', 'clientId', 'userId']) &&
    oneOf(row.status, ['COMPLETED', 'PENDING', 'CANCELLED']) &&
    oneOf(row.paymentStatus, ['PAID', 'UNPAID', 'PARTIALLY_PAID']) &&
    oneOf(row.documentType, ['RECEIPT', 'INVOICE']) && oneOf(row.saleType, ['IMMEDIATE', 'CREDIT']) &&
    Array.isArray(row.paymentMethods) && row.paymentMethods.every(value => oneOf(value, ['CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'BANK_TRANSFER']))
}

export function parseSyncResponse<R extends SyncResource> (input: unknown, resource: R, previous: SyncMeta | undefined): SyncResponse<R> {
  const invalid = () => { throw new Error('Respuesta de Zenith Sync inválida') }
  if (!object(input) || input.version !== 1 || !uuid(input.epoch)) return invalid()
  if (input.reset === true) return { version: 1, reset: true, epoch: input.epoch as string }

  if (input.resource !== resource || (previous && input.epoch !== previous.epoch) ||
      !Number.isSafeInteger(input.cursor) || typeof input.hasMore !== 'boolean' ||
      !Array.isArray(input.changes) || input.changes.length > 200) return invalid()

  let revision = previous?.cursor ?? 0
  const ids = new Set<string>()
  for (const change of input.changes) {
    if (!object(change) || !uuid(change.id) || ids.has(change.id as string) ||
        typeof change.revision !== 'number' || !Number.isSafeInteger(change.revision) || change.revision <= revision) return invalid()
    if (change.value !== null && (!object(change.value) || change.value.id !== change.id ||
      !(resource === 'products' ? product(change.value) : sale(change.value)))) return invalid()
    ids.add(change.id as string)
    revision = change.revision
  }
  if (input.cursor !== revision || (input.hasMore && !input.changes.length)) return invalid()
  return input as unknown as SyncPage<R>
}

export function parseSyncHead (input: unknown): SyncHead | undefined {
  if (!object(input) || input.version !== 1 || !uuid(input.epoch) || !object(input.revisions)) return
  const revisions = input.revisions
  if (!SYNC_RESOURCES.every(resource => typeof revisions[resource] === 'number' &&
    Number.isSafeInteger(revisions[resource]) && Number(revisions[resource]) >= 0)) return
  return {
    version: 1,
    epoch: input.epoch as string,
    revisions: Object.fromEntries(SYNC_RESOURCES.map(resource => [resource, revisions[resource]])) as SyncHead['revisions']
  }
}

export function matchesHead (position: SyncMeta | undefined, head: SyncHead, resource: SyncResource) {
  return position?.complete === true && position.epoch === head.epoch && position.cursor >= head.revisions[resource]
}
