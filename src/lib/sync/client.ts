import { matchesHead, parseSyncResponse, SYNC_RESOURCES, type SyncHead, type SyncMeta, type SyncResource, type SyncValues } from './protocol'
import { SyncStorage, type LocalSnapshot } from './storage'

export type SyncStatus = 'idle' | 'syncing' | 'ready' | 'stale' | 'unavailable'
export interface SyncState {
  status: SyncStatus
  updatedAt: number | null
  cursor?: number
  count?: number
  reason?: string
}

const initial = (): SyncState => ({ status: 'idle', updatedAt: null })
const MIN_INTERVAL = 5000
const MAX_PAGES = 100
type SyncFetch = (url: string, options?: RequestInit) => Promise<Response>
type Snapshot = LocalSnapshot<SyncResource>

function samePosition (a: SyncMeta | undefined, b: SyncMeta | undefined) {
  return a?.epoch === b?.epoch && a?.cursor === b?.cursor && a?.complete === b?.complete
}

export class SyncClient {
  readonly storage: SyncStorage
  private states = { products: initial(), sales: initial() }
  private jobs = new Map<SyncResource, Promise<void>>()
  private confirmed = new Set<SyncResource>()
  private snapshots = new Map<SyncResource, Snapshot>()
  private reads = new Map<SyncResource, Promise<Snapshot | undefined>>()
  private observed = new Map<SyncResource, SyncMeta>()
  private observation = { products: 0, sales: 0 }
  private invalidations = { products: 0, sales: 0 }
  private attempts = { products: 0, sales: 0 }
  private listeners = new Set<() => void>()
  private changes = new Set<(resource: SyncResource) => void>()
  private channel?: BroadcastChannel
  private head?: SyncHead
  private offline = false

  constructor (private readonly baseUrl: string, private readonly fetcher: SyncFetch = (url, options) => fetch(url, options)) {
    this.storage = new SyncStorage(baseUrl)
  }

  state = () => this.states

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  subscribeChanges (listener: (resource: SyncResource) => void) {
    this.changes.add(listener)
    this.connectChannel()
    return () => { this.changes.delete(listener) }
  }

  private connectChannel () {
    if (this.channel || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return
    try {
      this.channel = new BroadcastChannel('zenith-sync-v1:' + this.baseUrl)
      this.channel.onmessage = ({ data }) => {
        if (SYNC_RESOURCES.includes(data)) void this.observe(data, false)
      }
    } catch { /* optional cross-tab notification */ }
  }

  private emitChange (resource: SyncResource, broadcast = true) {
    for (const listener of this.changes) {
      try { listener(resource) } catch (error) { console.error(error) }
    }
    if (broadcast) {
      this.connectChannel()
      try { this.channel?.postMessage(resource) } catch { /* optional */ }
    }
  }

  private setState (resource: SyncResource, state: SyncState) {
    this.states = { ...this.states, [resource]: state }
    for (const listener of this.listeners) {
      try { listener() } catch (error) { console.error(error) }
    }
  }

  private async observe (resource: SyncResource, broadcast: boolean, confirmed = false, candidate?: Snapshot) {
    const token = ++this.observation[resource]
    try {
      const position = await this.storage.position(resource)
      if (token !== this.observation[resource]) return
      const previous = this.observed.get(resource)
      const changed = !samePosition(previous, position)
      if (position) this.observed.set(resource, position)
      else this.observed.delete(resource)
      if (changed) {
        this.snapshots.delete(resource)
        this.reads.delete(resource)
      }
      if (candidate && position && samePosition(candidate.meta, position)) {
        this.snapshots.set(resource, { ...candidate, meta: position })
      }
      if (position?.complete && (confirmed || changed)) {
        const existingCount = this.states[resource].count
        const count = changed || existingCount === undefined ? await this.storage.count(resource) : existingCount
        if (token === this.observation[resource]) {
          const isCurrent = confirmed || (!!this.head && matchesHead(position, this.head, resource))
          this.setState(resource, {
            status: this.offline ? 'stale' : isCurrent ? 'ready' : this.states[resource].status,
            updatedAt: position.updatedAt, cursor: position.cursor, count
          })
        }
      }
      // A newer observe may have started while counting. Its callback can
      // reuse the same metadata; do not lose the original change signal.
      if (changed) this.emitChange(resource, broadcast)
    } catch { /* read failure is handled by the next pull */ }
  }

  invalidate (resource: SyncResource) {
    this.invalidations[resource]++
    this.attempts[resource] = 0
  }

  clearHead () { this.head = undefined }

  setOffline (offline: boolean) {
    this.offline = offline
    if (!offline) return
    this.clearHead()
    for (const resource of SYNC_RESOURCES) {
      const state = this.states[resource]
      this.setState(resource, { ...state, status: state.updatedAt !== null ? 'stale' : 'unavailable', reason: 'Sin conexión' })
      void this.observe(resource, false)
    }
  }

  // Notifications contain only watermarks. A later watermark supersedes an
  // earlier one, and always reconciles against the durable local cursor.
  reconcile (head: SyncHead): Promise<void[]> {
    if (this.offline) return Promise.resolve([])
    const previous = this.head
    this.head = head
    return Promise.all(SYNC_RESOURCES.map(resource => {
      if (previous?.epoch !== head.epoch || previous.revisions[resource] !== head.revisions[resource]) {
        this.invalidate(resource)
      }
      if (this.states[resource].status === 'ready' && matchesHead(this.observed.get(resource), head, resource)) return Promise.resolve()
      this.setState(resource, { ...this.states[resource], status: 'syncing', reason: undefined })
      return this.refresh(resource, false, true)
    }))
  }

  // An acknowledged write is independent of the socket watermark. If a pull
  // was already in progress, queue a fresh one rather than reusing its result.
  refreshConfirmed (resource: SyncResource) {
    this.confirmed.add(resource)
    return this.refresh(resource, true)
  }

  refresh (resource: SyncResource, force = false, targetOnly = false): Promise<void> {
    const existing = this.jobs.get(resource)
    if (existing) return existing
    if (this.offline) return Promise.resolve()
    if (this.confirmed.delete(resource)) {
      force = true
      targetOnly = false
    }
    if (!force && !targetOnly && Date.now() - this.attempts[resource] < MIN_INTERVAL) return Promise.resolve()
    const generation = this.invalidations[resource]
    this.attempts[resource] = Date.now()
    const job = this.runExclusive(resource, force, targetOnly).finally(() => {
      this.jobs.delete(resource)
      if (this.confirmed.has(resource) && !this.offline) {
        void this.refresh(resource, true)
      } else if (generation !== this.invalidations[resource] && !this.offline) {
        this.attempts[resource] = 0
        void this.refresh(resource, !this.head, !!this.head)
      }
    })
    this.jobs.set(resource, job)
    return job
  }

  private async runExclusive (resource: SyncResource, force: boolean, targetOnly: boolean) {
    if (!this.baseUrl || typeof indexedDB === 'undefined') {
      this.setState(resource, { status: 'unavailable', updatedAt: null, reason: 'Almacenamiento local o URL de Aegis no disponible' })
      return
    }

    const run = async () => {
      if (this.offline) return
      const position = await this.storage.position(resource).catch(() => undefined)
      if (targetOnly && this.head && matchesHead(position, this.head, resource)) {
        await this.observe(resource, false, true)
        return
      }
      // In fallback, simultaneous tabs can reuse a very recent completed pull.
      if (!force && !targetOnly && position?.complete && position.updatedAt &&
          Date.now() - position.updatedAt < MIN_INTERVAL && this.states[resource].status !== 'stale') {
        await this.observe(resource, false, true)
        return
      }
      await this.pull(resource)
    }

    // The lock is scoped to one Aegis and resource; different resources may
    // download concurrently. CAS in storage remains the fallback and guard.
    if (typeof navigator !== 'undefined' && navigator.locks) {
      let entered = false
      try {
        await navigator.locks.request('zenith-sync-v1:' + this.baseUrl + ':' + resource, async () => {
          entered = true
          await run()
        })
        return
      } catch (error) {
        if (entered) {
          console.error('[Sync]', error)
          return
        }
      }
    }
    await run()
  }

  private async pull (resource: SyncResource) {
    let changed = false
    let resetCount = 0
    const cached = this.snapshots.get(resource)
    let working = cached ? { meta: cached.meta, rows: new Map(cached.items.map(row => [row.id, row])) } : undefined
    this.setState(resource, { ...this.states[resource], status: 'syncing', reason: undefined })
    try {
      for (let i = 0; i < MAX_PAGES; i++) {
        if (this.offline) throw new Error('Sin conexión')
        const position = await this.storage.position(resource)
        const params = new URLSearchParams({ cursor: String(position?.cursor ?? 0), limit: '100' })
        if (position) params.set('epoch', position.epoch)
        const response = await this.fetcher(`${this.baseUrl}/sync/v1/${resource}?${params}`, {
          cache: 'no-store', signal: AbortSignal.timeout(15000)
        })
        if (!response.ok) throw new Error('Aegis respondió HTTP ' + response.status)
        const page = parseSyncResponse(await response.json(), resource, position)
        if ('reset' in page) {
          if (++resetCount > 2) throw new Error('Reinicio de sincronización repetido')
          working = undefined
          changed = await this.storage.reset(resource, position, page.epoch) || changed
          continue
        }
        if (!await this.storage.apply(resource, position, page)) {
          working = undefined
          continue
        }
        if (working && samePosition(working.meta, position)) {
          for (const change of page.changes) {
            if (change.value === null) working.rows.delete(change.id)
            else working.rows.set(change.id, change.value)
          }
          working.meta = {
            epoch: page.epoch, cursor: page.cursor,
            complete: position?.complete === true || !page.hasMore,
            updatedAt: position?.updatedAt ?? null
          }
        } else working = undefined
        changed ||= page.changes.length > 0 || !position?.complete
        if (!page.hasMore) {
          const candidate = working ? { meta: working.meta, items: [...working.rows.values()] } : undefined
          await this.observe(resource, changed, true, candidate)
          return
        }
      }
      throw new Error('Sincronización todavía incompleta')
    } catch (error) {
      const current = await this.storage.position(resource).catch(() => undefined)
      // Even a partially applied delta is durable; expose it with a stale state.
      if (changed) await this.observe(resource, true)
      this.setState(resource, {
        status: current?.complete ? 'stale' : 'unavailable',
        updatedAt: current?.updatedAt ?? null, cursor: current?.cursor,
        count: await this.storage.count(resource).catch(() => undefined),
        reason: error instanceof Error ? error.message : 'No se pudo sincronizar'
      })
    }
  }

  private readLocal (resource: SyncResource): Promise<Snapshot | undefined> {
    const existing = this.reads.get(resource)
    if (existing) return existing
    const read = (async () => {
      const position = await this.storage.position(resource)
      if (!position?.complete) return
      const cached = this.snapshots.get(resource)
      if (cached && samePosition(cached.meta, position)) return cached
      const snapshot = await this.storage.read(resource)
      if (snapshot) this.snapshots.set(resource, snapshot)
      return snapshot
    })().catch(() => undefined).finally(() => {
      if (this.reads.get(resource) === read) this.reads.delete(resource)
    })
    this.reads.set(resource, read)
    return read
  }

  async readOne<R extends SyncResource> (resource: R, id: string): Promise<SyncValues[R] | undefined> {
    if (!this.baseUrl || typeof indexedDB === 'undefined') return
    // Product details can use the key directly without loading a full catalog.
    return this.storage.get(resource, id).catch(() => undefined)
  }

  async read<R extends SyncResource> (resource: R): Promise<LocalSnapshot<R> | undefined> {
    if (!this.baseUrl || typeof indexedDB === 'undefined') return
    const cached = await this.readLocal(resource)
    // A loaded view reads from IndexedDB/memory. Only the transport, explicit
    // refresh, or initial bootstrap requests a delta.
    if (cached) return cached as LocalSnapshot<R>
    if (this.offline) return
    await this.refresh(resource, false, !!this.head)
    return await this.readLocal(resource) as LocalSnapshot<R> | undefined
  }
}
