import 'fake-indexeddb/auto'
import { expect, test } from 'bun:test'
import { SyncStorage } from '@/lib/sync/storage'
import { SyncClient } from '@/lib/sync/client'
import { parseSyncResponse, type SyncPage } from '@/lib/sync/protocol'
import { filterProducts, filterSales } from '@/lib/sync/filters'
import type { ProductWithCodes } from '@/types/products/productTypes'
import type { SyncedSale } from '@/lib/sync/protocol'

const epoch = crypto.randomUUID()
const p: ProductWithCodes = {
  id: crypto.randomUUID(), title: 'Producto', subtitle: '', provider: '', brand: 'B', category: 'C',
  coverImageId: null, costPrice: 10, costCurrency: 'USD', salePrice: 100, saleCurrency: 'UYU', stock: -0.5, codes: []
}
function page (revision: number, value: ProductWithCodes | null = p, hasMore = false): SyncPage<'products'> {
  return { version: 1, resource: 'products', epoch, cursor: revision, hasMore, changes: [{ id: p.id, revision, value }] }
}
const storage = () => new SyncStorage(crypto.randomUUID())

test('partial baseline invisible, resume, update, deletion and empty valid snapshot', async () => {
  const local = storage()
  expect(await local.apply('products', undefined, page(1, p, true))).toBe(true)
  expect(await local.read('products')).toBeUndefined()
  const pos = await local.position('products')
  expect(pos?.cursor).toBe(1)
  await local.apply('products', pos, page(2, { ...p, stock: 9 }))
  expect((await local.read('products'))?.items[0]?.stock).toBe(9)
  await local.apply('products', await local.position('products'), page(3, null))
  expect((await local.read('products'))?.items).toEqual([])
})

test('late responses cannot overwrite a newer cursor in another tab', async () => {
  const local = storage()
  await local.apply('products', undefined, page(1))
  const pos = await local.position('products')
  expect(await local.apply('products', pos, page(3, { ...p, stock: 3 }))).toBe(true)
  expect(await local.apply('products', pos, page(2, { ...p, stock: 2 }))).toBe(false)
  expect((await local.read('products'))?.items[0]?.stock).toBe(3)
})

test('reset isolated from other resource and installation', async () => {
  const scope = crypto.randomUUID()
  const local = new SyncStorage(scope)
  await local.apply('products', undefined, page(1))
  expect((await new SyncStorage(scope).read('products'))?.items).toHaveLength(1)
  expect(await storage().read('products')).toBeUndefined()
  await local.reset('products', await local.position('products'), crypto.randomUUID())
  expect(await local.read('products')).toBeUndefined()
})

test('reject nonmonotonic cursor, invalid records and wrong epoch', () => {
  expect(parseSyncResponse(page(1), 'products', undefined)).toEqual(page(1))
  expect(() => parseSyncResponse({ ...page(1), cursor: 2 }, 'products', undefined)).toThrow()
  expect(() => parseSyncResponse(page(1, { ...p, salePrice: 1.5 }), 'products', undefined)).toThrow()
  expect(() => parseSyncResponse(page(1), 'products', { epoch: crypto.randomUUID(), cursor: 0, complete: false, updatedAt: null })).toThrow()
  expect(() => parseSyncResponse({ ...page(1), changes: [], hasMore: true }, 'products', undefined)).toThrow()
})

test('network failures preserve the cached baseline and reconnect with its cursor', async () => {
  let offline = false
  const seen: string[] = []
  const fetcher = (async (url: string) => {
    if (offline) throw new Error('offline')
    const cursor = new URL(url).searchParams.get('cursor')
    seen.push(cursor!)
    return Response.json(cursor === '0' ? page(1) : page(2, { ...p, stock: 17 }))
  })
  const client = new SyncClient('https://' + crypto.randomUUID() + '.example', fetcher)
  await client.refresh('products')
  offline = true
  await client.refresh('products', true)
  expect(client.state().products.status).toBe('stale')
  expect((await client.storage.read('products'))?.items[0]?.stock).toBe(p.stock)
  offline = false
  await client.refresh('products', true)
  expect(seen).toEqual(['0', '1'])
  expect((await client.storage.read('products'))?.items[0]?.stock).toBe(17)
})

test('filters preserve empty arrays, negative stocks and exact subcentavo bounds', () => {
  expect(filterProducts([p], { stock: { max: 0 } })).toEqual([p])
  expect(filterProducts([p], { categories: [] })).toEqual([])
  expect(filterProducts([p], { costPrice: { currency: 'UYU', min: 405 } })).toEqual([])
  expect(filterProducts([p], { costPrice: { currency: 'UYU', max: 404 } })).toEqual([])
  expect(filterProducts([p], { costPrice: { currency: 'UYU', min: 404, max: 405 } })).toEqual([p])
  const sale = { id: crypto.randomUUID(), paymentMethods: ['CASH', 'DEBIT_CARD'] } as SyncedSale
  expect(filterSales([sale], { paymentMethods: [] })).toEqual([])
  expect(filterSales([sale], { paymentMethods: ['DEBIT_CARD'] })).toEqual([sale])
})

test('resume interrupted initial download without exposing partial data', async () => {
  let calls = 0
  const fetcher = (async (url: string) => {
    const cursor = new URL(url).searchParams.get('cursor')
    calls++
    if (calls === 1) return Response.json(page(1, p, true))
    if (calls === 2) throw new Error('offline')
    expect(cursor).toBe('1')
    return Response.json(page(2, { ...p, stock: 30 }))
  })
  const client = new SyncClient('https://' + crypto.randomUUID() + '.example', fetcher)
  await client.refresh('products')
  expect(await client.storage.read('products')).toBeUndefined()
  expect((await client.storage.position('products'))?.cursor).toBe(1)
  await client.refresh('products', true)
  expect((await client.storage.read('products'))?.items[0]?.stock).toBe(30)
})

test('epoch reset discards deleted server records and starts again at zero', async () => {
  const nextEpoch = crypto.randomUUID()
  let calls = 0
  const fetcher = (async (url: string) => {
    const query = new URL(url).searchParams
    calls++
    if (calls === 1) return Response.json(page(1))
    if (calls === 2) return Response.json({ version: 1, reset: true, epoch: nextEpoch })
    expect(query.get('cursor')).toBe('0')
    expect(query.get('epoch')).toBe(nextEpoch)
    return Response.json({ version: 1, resource: 'products', epoch: nextEpoch, cursor: 0, hasMore: false, changes: [] })
  })
  const client = new SyncClient('https://' + crypto.randomUUID() + '.example', fetcher)
  await client.refresh('products')
  await client.refresh('products', true)
  expect((await client.storage.read('products'))?.items).toEqual([])
  expect((await client.storage.position('products'))?.epoch).toBe(nextEpoch)
})

test('malformed response leaves cursor and data unchanged', async () => {
  let corrupt = false
  const fetcher = (async () => Response.json(corrupt ? { ...page(2), cursor: 3 } : page(1)))
  const client = new SyncClient('https://' + crypto.randomUUID() + '.example', fetcher)
  await client.refresh('products')
  corrupt = true
  await client.refresh('products', true)
  expect((await client.storage.position('products'))?.cursor).toBe(1)
  expect((await client.storage.read('products'))?.items).toEqual([p])
  expect(client.state().products.status).toBe('stale')
})
