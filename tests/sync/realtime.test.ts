import 'fake-indexeddb/auto'
import { expect, test } from 'bun:test'
import { SyncClient } from '@/lib/sync/client'
import { parseSyncHead, type SyncHead, type SyncPage } from '@/lib/sync/protocol'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { reconcileLiveRows } from '@/lib/search/liveRows'

const product: ProductWithCodes = {
  id: crypto.randomUUID(), title: 'Producto', subtitle: '', provider: '', brand: '', category: '',
  costPrice: 10, salePrice: 20, stock: 3, costCurrency: 'UYU', saleCurrency: 'UYU', coverImageId: null, codes: []
}

function fakeServer () {
  const head: SyncHead = { version: 1, epoch: crypto.randomUUID(), revisions: { products: 1, sales: 0 } }
  const calls: string[] = []
  let value = product
  let blocked: Promise<void> | undefined
  const client = new SyncClient('https://' + crypto.randomUUID() + '.example', async url => {
    const parsed = new URL(url)
    const resource = parsed.pathname.split('/').at(-1)
    const cursor = Number(parsed.searchParams.get('cursor'))
    calls.push(resource + ':' + cursor)
    const snapshot = structuredClone(head)
    const captured = value
    if (blocked) await blocked
    const page = resource === 'products'
      ? { cursor: snapshot.revisions.products, changes: cursor < snapshot.revisions.products
        ? [{ id: product.id, revision: snapshot.revisions.products, value: captured }] : [] }
      : { cursor: 0, changes: [] }
    return Response.json({ version: 1, epoch: snapshot.epoch, resource, hasMore: false, ...page })
  })
  return {
    client, head, calls,
    edit (stock: number) { head.revisions.products++; value = { ...product, stock } },
    block () {
      let release!: () => void
      blocked = new Promise(resolve => { release = resolve })
      return () => { blocked = undefined; release() }
    }
  }
}

async function until (condition: () => boolean) {
  const start = Date.now()
  while (!condition()) {
    if (Date.now() - start > 1500) throw new Error('Tiempo de espera agotado')
    await Bun.sleep(5)
  }
}

test('validates websocket heads, no values or unbounded revisions', () => {
  const { head } = fakeServer()
  expect(parseSyncHead(head)).toEqual(head)
  expect(parseSyncHead({ ...head, version: 2 })).toBeUndefined()
  expect(parseSyncHead({ ...head, revisions: { products: -1, sales: 0 } })).toBeUndefined()
  expect(parseSyncHead({ ...head, revisions: { products: Number.MAX_SAFE_INTEGER + 1, sales: 0 } })).toBeUndefined()
})

test('one initial baseline, repeated view reads and identical heads need no HTTP', async () => {
  const { client, head, calls, edit } = fakeServer()
  await client.reconcile(structuredClone(head))
  expect(calls.sort()).toEqual(['products:0', 'sales:0'])
  const first = await client.read('products')
  expect(await client.read('products')).toBe(first)
  expect((await client.read('sales'))?.items).toEqual([])
  await client.reconcile(structuredClone(head))
  expect(calls).toHaveLength(2)
  edit(11)
  await client.reconcile(structuredClone(head))
  expect(calls).toHaveLength(3)
  expect(calls.at(-1)).toBe('products:1')
  expect((await client.read('products'))?.items[0]?.stock).toBe(11)
  expect(first?.items[0]?.stock).toBe(3)
  expect(calls).toHaveLength(3)
})

test('a newer head during an in-flight delta is reconciled after that job', async () => {
  const { client, head, calls, edit, block } = fakeServer()
  await client.reconcile(structuredClone(head))
  edit(5)
  const release = block()
  const previous = client.reconcile(structuredClone(head))
  await until(() => calls.includes('products:1'))
  edit(9)
  void client.reconcile(structuredClone(head))
  release()
  await previous
  await until(() => client.state().products.cursor === 3)
  expect((await client.read('products'))?.items[0]?.stock).toBe(9)
  expect(calls.filter(call => call.startsWith('products:'))).toEqual(['products:0', 'products:1', 'products:2'])
})

test('disconnect uses local data and reconnect reconciles missed changes', async () => {
  const { client, head, calls, edit } = fakeServer()
  await client.reconcile(structuredClone(head))
  client.setOffline(true)
  edit(16)
  expect((await client.read('products'))?.items[0]?.stock).toBe(3)
  expect(client.state().products.status).toBe('stale')
  expect(calls).toHaveLength(2)
  client.setOffline(false)
  await client.reconcile(structuredClone(head))
  expect((await client.read('products'))?.items[0]?.stock).toBe(16)
  expect(client.state().products.status).toBe('ready')
  expect(calls).toHaveLength(3)
})

test('a second tab with the same database reuses the synced cursor', async () => {
  const scope = 'https://' + crypto.randomUUID() + '.example'
  const epoch = crypto.randomUUID()
  const head: SyncHead = { version: 1, epoch, revisions: { products: 1, sales: 0 } }
  const page: SyncPage<'products'> = { version: 1, resource: 'products', epoch, cursor: 1, hasMore: false,
    changes: [{ id: product.id, revision: 1, value: product }] }
  const first = new SyncClient(scope, async url => Response.json(url.includes('/products?') ? page : {
    version: 1, resource: 'sales', epoch, cursor: 0, hasMore: false, changes: []
  }))
  await first.reconcile(head)
  let attempts = 0
  const second = new SyncClient(scope, async () => { attempts++; throw Error('No debe descargar') })
  await second.reconcile(head)
  expect(attempts).toBe(0)
  expect(second.state().products.status).toBe('ready')
  expect((await second.read('products'))?.items).toEqual([product])
})

test('protected browsing defers insertions and reordering but updates fields and removes deleted rows', () => {
  const old = [{ id: 'a', stock: 5 }, { id: 'b', stock: 7 }, { id: 'c', stock: 4 }]
  const incoming = [{ id: 'new', stock: 10 }, { id: 'c', stock: 8 }, { id: 'a', stock: 2 }]
  expect(reconcileLiveRows(old, incoming, true)).toEqual({
    rows: [{ id: 'a', stock: 2 }, { id: 'c', stock: 8 }], pending: true, added: 1
  })
  expect(reconcileLiveRows(old, incoming, false)).toEqual({ rows: incoming, pending: false, added: 0 })
  expect(reconcileLiveRows(old, [old[0]!, old[2]!], true).pending).toBe(false)
})

test('concurrent browser tabs coalesce HTTP transfers through a per-resource lock', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'locks')
  const queue = new Map<string, Promise<unknown>>()
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: {
      request (name: string, callback: () => Promise<unknown>) {
        const previous = queue.get(name) ?? Promise.resolve()
        const next = previous.then(callback, callback)
        queue.set(name, next)
        return next
      }
    }
  })
  try {
    const scope = 'https://' + crypto.randomUUID() + '.example'
    const head: SyncHead = { version: 1, epoch: crypto.randomUUID(), revisions: { products: 1, sales: 0 } }
    const calls: string[] = []
    const fetcher = async (url: string) => {
      const resource = new URL(url).pathname.split('/').at(-1)
      calls.push(resource!)
      await Bun.sleep(5)
      return Response.json({ version: 1, resource, epoch: head.epoch, hasMore: false,
        cursor: resource === 'products' ? head.revisions.products : 0,
        changes: resource === 'products' ? [{ id: product.id, revision: head.revisions.products, value: { ...product, stock: head.revisions.products } }] : [] })
    }
    const a = new SyncClient(scope, fetcher), b = new SyncClient(scope, fetcher)
    await Promise.all([a.reconcile(structuredClone(head)), b.reconcile(structuredClone(head))])
    expect(calls.sort()).toEqual(['products', 'sales'])
    head.revisions.products = 2
    await Promise.all([a.reconcile(structuredClone(head)), b.reconcile(structuredClone(head))])
    expect(calls).toHaveLength(3)
    expect((await a.readOne('products', product.id))?.stock).toBe(2)
    expect((await b.readOne('products', product.id))?.stock).toBe(2)
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'locks', descriptor)
    else Reflect.deleteProperty(navigator, 'locks')
  }
})

// Regression: DevTools can emit an offline signal while another tab still
// reaches Aegis. The transport must trust its own connection and actual pulls.
test('browser offline hint does not prevent the connected tab from remaining live', async () => {
  const { SyncRealtime } = await import('@/lib/sync/realtime')
  const { EventEmitter } = await import('node:events')
  const globals = ['window', 'document'] as const
  const descriptors = globals.map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  const onLine = Object.getOwnPropertyDescriptor(navigator, 'onLine')
  const browser = new EventTarget()
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser })
  Object.defineProperty(globalThis, 'document', { configurable: true, value: document })
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
  const head: SyncHead = { version: 1, epoch: crypto.randomUUID(), revisions: { products: 1, sales: 0 } }
  let blocked = false
  const scope = 'https://' + crypto.randomUUID() + '.example'
  function terminal (canReach: () => boolean) {
    const client = new SyncClient(scope, async url => {
      if (!canReach()) throw new Error('Network disconnected')
      const parsed = new URL(url)
      const resource = parsed.pathname.split('/').at(-1)
      const cursor = Number(parsed.searchParams.get('cursor'))
      const revision = head.revisions.products
      return Response.json({
        version: 1, resource, epoch: head.epoch, hasMore: false,
        cursor: resource === 'products' ? revision : 0,
        changes: resource === 'products' && cursor < revision
          ? [{ id: product.id, revision, value: { ...product, stock: revision } }] : []
      })
    })
    class FakeSocket extends EventEmitter {
      connected = false
      active = false
      connect () {
        this.active = true
        queueMicrotask(() => {
          if (!this.active) return
          if (!canReach()) { this.emit('connect_error'); return }
          this.connected = true
          this.emit('connect')
          this.emit('sync:head', structuredClone(head))
        })
        return this
      }

      disconnect () {
        this.connected = false
        this.active = false
        this.emit('disconnect')
        return this
      }
    }
    const socket = new FakeSocket()
    const transport = new SyncRealtime(client, () => socket as unknown as import('socket.io-client').Socket)
    return { client, socket, transport }
  }
  const a = terminal(() => !blocked), b = terminal(() => true)
  const stopA = a.transport.start(), stopB = b.transport.start()
  try {
    await until(() => [a, b].every(tab => tab.transport.state() === 'live' &&
      Object.values(tab.client.state()).every(state => state.status === 'ready')))
    blocked = true
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
    browser.dispatchEvent(new Event('offline'))
    await until(() => a.transport.state() === 'offline' && b.transport.state() === 'live' &&
      Object.values(b.client.state()).every(state => state.status === 'ready'))
    expect(a.client.state().products.status).toBe('stale')
    head.revisions.products = 2
    b.socket.emit('sync:head', structuredClone(head))
    await until(() => b.client.state().products.cursor === 2 && b.client.state().products.status === 'ready')
    expect(b.transport.state()).toBe('live')
    expect((await b.client.readOne('products', product.id))?.stock).toBe(2)
    blocked = false
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
    browser.dispatchEvent(new Event('online'))
    await until(() => a.transport.state() === 'live' && a.client.state().products.cursor === 2 &&
      a.client.state().products.status === 'ready')
    expect(b.transport.state()).toBe('live')
    // No sync:head is emitted for this confirmed write.
    head.revisions.products = 3
    b.transport.confirmedChange(['products', 'sales'])
    await until(() => b.client.state().products.cursor === 3)
    expect((await b.client.readOne('products', product.id))?.stock).toBe(3)
  } finally {
    stopA()
    stopB()
    globals.forEach((key, i) => {
      const descriptor = descriptors[i]
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    })
    if (onLine) Object.defineProperty(navigator, 'onLine', onLine)
    else Reflect.deleteProperty(navigator, 'onLine')
  }
})

test('confirmed writes pull immediately even in live or connecting mode with no socket notification', async () => {
  const { SyncRealtime } = await import('@/lib/sync/realtime')
  const { client, head, calls, edit } = fakeServer()
  await client.reconcile(structuredClone(head))
  const transport = new SyncRealtime(client, () => undefined)
  edit(8)
  transport.confirmedChange(['products'])
  await until(() => client.state().products.cursor === 2)
  expect((await client.readOne('products', product.id))?.stock).toBe(8)
  expect(calls.at(-1)).toBe('products:1')

  // A confirmed sale refreshes both the sale and the affected stocks.
  edit(7)
  transport.confirmedChange(['products', 'sales'])
  await until(() => client.state().products.cursor === 3 && calls.filter(call => call === 'sales:0').length === 2)
  expect((await client.readOne('products', product.id))?.stock).toBe(7)
})

test('a confirmed write during an older pull queues a forced delta even with an unchanged head', async () => {
  const { client, head, calls, edit, block } = fakeServer()
  await client.reconcile(structuredClone(head))
  const release = block()
  const previous = client.refresh('products', true)
  await until(() => calls.includes('products:1'))
  edit(32)
  void client.refreshConfirmed('products')
  release()
  await previous
  await until(() => client.state().products.cursor === 2)
  expect((await client.readOne('products', product.id))?.stock).toBe(32)
  expect(calls.filter(call => call.startsWith('products:'))).toEqual(['products:0', 'products:1', 'products:1'])
})
