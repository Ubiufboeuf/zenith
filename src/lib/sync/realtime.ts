import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/constants/envConstants'
import { sync } from './index'
import type { SyncClient } from './client'
import { parseSyncHead, SYNC_RESOURCES, type SyncHead } from './protocol'

export type SyncTransportStatus = 'connecting' | 'live' | 'fallback' | 'offline'

export class SyncRealtime {
  private socket?: Socket
  private status: SyncTransportStatus = 'connecting'
  private listeners = new Set<() => void>()
  private head?: SyncHead
  private waiting?: ReturnType<typeof setTimeout>
  private timer?: ReturnType<typeof setTimeout>
  private running = false

  constructor (private readonly client: SyncClient, private readonly createSocket: () => Socket | undefined) {}

  state = () => this.status

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private setStatus (status: SyncTransportStatus) {
    if (this.status === status) return
    this.status = status
    for (const listener of this.listeners) {
      try { listener() } catch (error) { console.error(error) }
    }
  }

  private stopWaiting () {
    clearTimeout(this.waiting)
    this.waiting = undefined
  }

  private fallback = () => {
    if (!this.running) return
    const wasFallback = this.status === 'fallback' || this.status === 'offline'
    this.stopWaiting()
    this.head = undefined
    this.client.clearHead()
    if (!wasFallback) {
      this.setStatus('fallback')
      void this.refreshFallback(true)
    }
  }

  private connect = () => {
    if (!this.running) return
    this.stopWaiting()
    this.setStatus('connecting')
    // Older Aegis servers may have Socket.IO but no Sync namespace.
    this.waiting = setTimeout(this.fallback, 5000)
  }

  private receive = (payload: unknown) => {
    if (!this.running) return
    const head = parseSyncHead(payload)
    if (!head) { this.fallback(); return }
    this.stopWaiting()
    this.head = head
    this.setStatus('live')
    if (document.visibilityState === 'visible') void this.client.reconcile(head)
  }

  private offline = () => {
    // Browser offline events are only hints (including DevTools emulation).
    // Revalidate this tab's connection instead of blocking its requests or
    // invalidating another tab that can still reach Aegis.
    if (!this.running) return
    this.fallback()
    if (this.socket?.connected) {
      this.socket.disconnect()
      this.socket.connect()
    } else if (this.socket && !this.socket.active) {
      this.socket.connect()
    }
  }

  private online = () => {
    if (this.socket?.connected && this.head) {
      this.receive(this.head)
      return
    }
    this.connect()
    if (this.socket) {
      if (this.socket.connected) this.socket.disconnect()
      this.socket.connect()
    } else this.fallback()
  }

  private visible = () => {
    if (document.visibilityState !== 'visible') return
    if (this.status === 'fallback' || this.status === 'offline') {
      if (this.socket && !this.socket.active) this.socket.connect()
      void this.refreshFallback()
    } else if (this.status === 'live' && this.head) {
      // No HTTP transfer if the durable cursors are already at the head.
      void this.client.reconcile(this.head)
    }
  }

  private tick = () => {
    if (!this.running) return
    if (document.visibilityState === 'visible') {
      if (this.status === 'fallback' || this.status === 'offline') {
        if (this.socket && !this.socket.active) this.socket.connect()
        void this.refreshFallback()
      } else if (this.status === 'live' && this.head &&
        Object.values(this.client.state()).some(state => state.status === 'stale' || state.status === 'unavailable')) {
        // Retry a failed delta even if the server's head hasn't changed.
        void this.client.reconcile(this.head)
      }
    }
    // Jitter spreads degraded-mode polling across devices. In live mode
    // healthy clients issue no periodic data requests.
    this.timer = setTimeout(this.tick, 45000 + Math.random() * 15000)
  }

  private async refreshFallback (force = false) {
    await this.refresh(force)
    if (!this.running || (this.status !== 'fallback' && this.status !== 'offline')) return
    const failed = Object.values(this.client.state()).every(state => state.status === 'stale' || state.status === 'unavailable')
    this.setStatus(failed && !this.socket?.connected ? 'offline' : 'fallback')
  }

  refresh (force = false) {
    return Promise.all(SYNC_RESOURCES.map(resource => this.client.refresh(resource, force)))
  }

  confirmedChange (resources: readonly (typeof SYNC_RESOURCES[number])[]) {
    // A confirmed local write must not wait for a possibly lost socket event.
    // IndexedDB and BroadcastChannel propagate the resulting delta to tabs.
    for (const resource of resources) void this.client.refreshConfirmed(resource)
  }

  start () {
    if (this.running) return () => {}
    this.running = true
    this.socket = this.createSocket()
    if (this.socket) {
      this.socket.on('connect', this.connect)
      this.socket.on('sync:head', this.receive)
      this.socket.on('sync:unavailable', this.fallback)
      this.socket.on('disconnect', this.fallback)
      this.socket.on('connect_error', this.fallback)
    }
    window.addEventListener('online', this.online)
    window.addEventListener('offline', this.offline)
    document.addEventListener('visibilitychange', this.visible)
    window.addEventListener('pageshow', this.visible)
    this.online()
    this.tick()

    return () => {
      this.running = false
      this.stopWaiting()
      clearTimeout(this.timer)
      this.socket?.removeAllListeners()
      this.socket?.disconnect()
      this.socket = undefined
      this.head = undefined
      this.client.clearHead()
      window.removeEventListener('online', this.online)
      window.removeEventListener('offline', this.offline)
      document.removeEventListener('visibilitychange', this.visible)
      window.removeEventListener('pageshow', this.visible)
    }
  }
}

// Same Engine.IO path as Link, separate namespace.
export const syncRealtime = new SyncRealtime(sync, () => API_URL
  ? io(API_URL.replace(/\/$/, '') + '/sync-v1', {
    autoConnect: false, forceNew: true,
    transports: ['websocket', 'polling'], tryAllTransports: true,
    timeout: 5000, reconnectionDelayMax: 15000
  })
  : undefined)
