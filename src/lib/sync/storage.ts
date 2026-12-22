import type { SyncMeta, SyncPage, SyncResource, SyncValues } from './protocol'

export interface LocalSnapshot<R extends SyncResource> {
  meta: SyncMeta
  items: SyncValues[R][]
}

function request<T> (req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function done (tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('Transacción Sync cancelada'))
  })
}

function samePosition (a: SyncMeta | undefined, b: SyncMeta | undefined) {
  return a?.epoch === b?.epoch && a?.cursor === b?.cursor && a?.complete === b?.complete
}

// Isolated from drafts, pending operations and other Aegis installations.
export class SyncStorage {
  constructor (private readonly scope: string) {}

  private async open () {
    const opening = indexedDB.open('zenith-sync-v1:' + this.scope, 1)
    opening.onupgradeneeded = () => {
      const db = opening.result
      db.createObjectStore('meta')
      db.createObjectStore('products', { keyPath: 'id' })
      db.createObjectStore('sales', { keyPath: 'id' })
    }
    const db = await request(opening)
    db.onversionchange = () => db.close()
    return db
  }

  async position (resource: SyncResource): Promise<SyncMeta | undefined> {
    const db = await this.open()
    try {
      return await request(db.transaction('meta').objectStore('meta').get(resource))
    } finally { db.close() }
  }

  async count (resource: SyncResource): Promise<number> {
    const db = await this.open()
    try {
      return await request(db.transaction(resource).objectStore(resource).count())
    } finally { db.close() }
  }

  async read<R extends SyncResource> (resource: R): Promise<LocalSnapshot<R> | undefined> {
    const db = await this.open()
    try {
      const tx = db.transaction(['meta', resource])
      const [meta, items] = await Promise.all([
        request<SyncMeta | undefined>(tx.objectStore('meta').get(resource)),
        request<SyncValues[R][]>(tx.objectStore(resource).getAll())
      ])
      if (meta?.complete) return { meta, items }
    } finally { db.close() }
  }

  async get<R extends SyncResource> (resource: R, id: string): Promise<SyncValues[R] | undefined> {
    const db = await this.open()
    try {
      const tx = db.transaction(['meta', resource])
      const [meta, item] = await Promise.all([
        request<SyncMeta | undefined>(tx.objectStore('meta').get(resource)),
        request<SyncValues[R] | undefined>(tx.objectStore(resource).get(id))
      ])
      if (meta?.complete) return item
    } finally { db.close() }
  }

  private async write (resource: SyncResource, previous: SyncMeta | undefined, update: (store: IDBObjectStore) => SyncMeta): Promise<boolean> {
    const db = await this.open()
    try {
      const tx = db.transaction(['meta', resource], 'readwrite')
      const completed = done(tx)
      // Attach the rejection handler immediately, even if a request fails first.
      void completed.catch(() => {})
      try {
        const metaStore = tx.objectStore('meta')
        const current = await request<SyncMeta | undefined>(metaStore.get(resource))
        // Compare-and-swap protects against outdated responses in other tabs.
        if (!samePosition(current, previous)) {
          await completed
          return false
        }
        const next = update(tx.objectStore(resource))
        metaStore.put(next, resource)
        await completed
        return true
      } catch (error) {
        try { tx.abort() } catch { /* already finished */ }
        await completed.catch(() => {})
        throw error
      }
    } finally { db.close() }
  }

  reset (resource: SyncResource, previous: SyncMeta | undefined, epoch: string) {
    return this.write(resource, previous, store => {
      store.clear()
      return { epoch, cursor: 0, complete: false, updatedAt: null }
    })
  }

  apply<R extends SyncResource> (resource: R, previous: SyncMeta | undefined, page: SyncPage<R>) {
    return this.write(resource, previous, store => {
      for (const change of page.changes) {
        if (change.value === null) store.delete(change.id)
        else store.put(change.value)
      }
      return {
        epoch: page.epoch,
        cursor: page.cursor,
        complete: previous?.complete === true || !page.hasMore,
        updatedAt: page.hasMore ? previous?.updatedAt ?? null : Date.now()
      }
    })
  }
}
