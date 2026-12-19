import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/constants/envConstants'
import { Emitter } from './emitter'
import type { LinkActions, LinkRequest, LinkedSale, LinkDevice, LinkEvents, LinkInvitation, LinkSession, LinkStatus } from '@/types/linkTypes'

interface LinkState {
  device: LinkDevice
  session: LinkSession
}

interface LinkReply {
  error?: string
  invitation?: { code: string, token: string, ttlMs: number }
}

export class ZenithLink<Events extends LinkEvents = LinkEvents> {
  #socket?: Socket
  #handler?: (request: LinkRequest) => LinkActions[keyof LinkActions]['result']
  #emitter = new Emitter<Events>()
  #device?: LinkDevice
  #session?: LinkSession
  #status: LinkStatus = 'disconnected'

  getStatus () { return this.#status }
  getRole () { return this.#device?.role }
  getSession () { return this.#session }
  isConnected () { return this.#socket?.connected ?? false }
  isHost () { return this.getRole() === 'host' }
  isGuest () { return this.getRole() === 'guest' }

  getDevice () { return this.#device }
  getDeviceId () { return this.#device?.id }
  getAllDevices () { return this.#session?.devices ?? [] }
  getDevices () { return this.getAllDevices().filter(device => device.id !== this.getDeviceId()) }
  getDeviceById (id: string) { return this.getAllDevices().find(device => device.id === id) }
  getHost () { return this.getAllDevices().find(device => device.role === 'host') }

  async createSession () {
    await this.#request('link:create')
    return this.#session
  }

  async createInvitation (): Promise<LinkInvitation> {
    const { invitation } = await this.#request('link:invite')
    if (!invitation) throw new Error('No se pudo generar la invitación.')
    const url = new URL('/link', location.origin)
    url.hash = 'join=' + invitation.token
    return { url: url.href, code: invitation.code, ttlMs: invitation.ttlMs, expiresAt: Date.now() + invitation.ttlMs }
  }

  async generateQR (invitation: LinkInvitation) {
    const [{ default: QRCode }, { BrowserQRCodeReader }] = await Promise.all([
      import('qrcode'), import('@zxing/browser')
    ])
    const reader = new BrowserQRCodeReader()
    // Probar la máscara automática primero. Si ZXing no la lee, cambiar el patrón sin renovar el PIN.
    for (const maskPattern of [undefined, 0, 1, 2, 3, 4, 5, 6, 7] as const) {
      const canvas = await QRCode.toCanvas(invitation.url, { scale: 8, margin: 4, maskPattern })
      try {
        if (reader.decodeFromCanvas(canvas).getText() === invitation.url) return canvas.toDataURL()
      } catch {
        continue
      }
    }
    throw new Error('No se pudo generar un QR legible. Usá el código de seis dígitos.')
  }

  async joinSession (code: string) {
    await this.#request('link:join', code.trim())
    return this.#session
  }

  async leaveSession () {
    await this.#request('link:leave')
  }

  async closeSession () {
    if (!this.isHost()) throw new Error('Solo el anfitrión puede cerrar la sesión.')
    await this.leaveSession()
  }

  async request<K extends keyof LinkActions> (event: K, data: LinkActions[K]['data']): Promise<LinkActions[K]['result']> {
    const host = this.getHost()
    if (!this.isGuest() || !host || !this.#socket?.connected) throw new Error('Sin anfitrión vinculado.')
    const response = await this.#socket.timeout(6500).emitWithAck('link:action', host.id, { event, data })
      .catch(() => { throw new Error('Sin confirmación. Revisá la venta antes de repetir la acción.') })
    if (response.error) throw new Error(response.error)
    if (this.getHost()?.id !== host.id) throw new Error('La vinculación cambió.')
    return response.value
  }

  handleActions (handler: (request: LinkRequest) => LinkActions[keyof LinkActions]['result']) {
    this.#handler = handler
    return () => {
      if (this.#handler === handler) this.#handler = undefined
    }
  }

  publishSale (sale: LinkedSale | null) {
    const guest = this.getDevices()[0]
    if (this.isHost() && guest && this.#socket?.connected) this.#socket.emit('sale:update', guest.id, sale)
  }

  async ping () {
    await this.#request('link:ping', this.#session?.id)
  }

  on<K extends keyof Events> (event: K, listener: (data: Events[K]) => void) {
    return this.#emitter.on(event, listener)
  }

  connect () {
    if (this.#socket?.active) return
    if (!this.#socket) {
      this.#socket = io(API_URL, {
        autoConnect: false,
        transports: ['websocket']
      })
      this.#registerListeners(this.#socket)
    }
    this.#setStatus('connecting')
    this.#socket.connect()
  }

  disconnect () {
    this.#socket?.disconnect()
    this.#setStatus('disconnected')
  }

  async #request (event: 'link:create' | 'link:invite' | 'link:join' | 'link:leave' | 'link:ping', value?: string) {
    const socket = this.#socket
    if (!socket?.connected) throw new Error('Sin conexión con Aegis.')
    const reply: LinkReply = await socket.timeout(5000).emitWithAck(event, value)
      .catch(() => { throw new Error('Aegis no respondió. Revisá la conexión.') })
    if (reply.error) throw new Error(reply.error)
    return reply
  }

  #registerListeners (socket: Socket) {
    const update = () => this.#setStatus(socket.active ? 'reconnecting' : 'disconnected')
    socket.on('connect', () => this.#setStatus('connected'))
    socket.on('disconnect', () => {
      update()
      this.#setSession(null)
    })
    socket.on('connect_error', update)
    socket.on('link:state', (state: LinkState | null) => this.#setSession(state))
    socket.on('sale:update', (hostId: string, sale: LinkedSale | null) => {
      if (this.isGuest() && this.getHost()?.id === hostId) this.#emitter.emit('sale:update', sale)
    })
    socket.on('link:action', (guestId: string, request: LinkRequest, reply: (response: unknown) => void) => {
      if (!this.isHost() || this.getDevices()[0]?.id !== guestId || !this.#handler) {
        return reply({ error: 'El anfitrión todavía no compartió una venta.' })
      }
      try {
        reply({ value: this.#handler(request) })
      } catch (error) {
        reply({ error: error instanceof Error ? error.message : 'No se pudo realizar la acción.' })
      }
    })
    socket.on('link:ping', (sessionId: string, reply: (ok: boolean) => void) => {
      const peer = this.getDevices()[0]
      if (!peer || sessionId !== this.#session?.id) return reply(false)
      this.#emitter.emit('link:ping', peer)
      reply(true)
    })
  }

  #setSession (state: LinkState | null) {
    const previous = this.getDevices()[0]
    this.#device = state?.device
    this.#session = state?.session
    const peer = this.getDevices()[0]
    if (this.isConnected()) this.#setStatus(this.isHost() && !peer ? 'waiting' : 'connected')
    this.#emitter.emit('session:change', this.#session)
    if (previous && previous.id !== peer?.id) this.#emitter.emit('device:disconnected', { ...previous, connected: false })
    if (peer && peer.id !== previous?.id) this.#emitter.emit('device:connected', peer)
  }

  #setStatus (status: LinkStatus) {
    if (this.#status === status) return
    this.#status = status
    this.#emitter.emit('status:change', status)
  }
}

export const link = new ZenithLink()

if (typeof window !== 'undefined' && import.meta.env.DEV) {
  Object.assign(window, { __ZENITH_LINK__: link })
}
