import { destinations, type LinkDestination } from '@/types/linkTypes'
import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/constants/envConstants'
import { Emitter } from './emitter'
import type { LinkActions, LinkRequest, LinkedSale, LinkDevice, LinkEvents, LinkInvitation, LinkSession, LinkStatus } from '@/types/linkTypes'

export const ticketKey = 'zenith:link:resume'

interface LinkState {
  key?: string
  device: LinkDevice
  session: LinkSession
}

interface LinkReply {
  error?: string
  invitation?: { code: string, token: string, ttlMs: number }
}

export class ZenithLink<Events extends LinkEvents = LinkEvents> {
  #socket?: Socket
  #handlers = new Map<string, (request: LinkRequest) => LinkActions[keyof LinkActions]['result']>()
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
    const response = await this.#socket.timeout(33000).emitWithAck('link:action', host.id, { event, data })
      .catch(() => { throw new Error('Sin confirmación. Revisá el resultado antes de repetir la acción.') })
    if (response.error) throw new Error(response.error)
    if (this.getHost()?.id !== host.id) throw new Error('La vinculación cambió.')
    return response.value
  }

  handleActions (handler: (request: LinkRequest) => LinkActions[keyof LinkActions]['result'], id = '*') {
    this.#handlers.set(id, handler)
    return () => {
      if (this.#handlers.get(id) === handler) this.#handlers.delete(id)
    }
  }

  cancelInvitation () {
    if (this.isHost() && this.isConnected()) this.#socket?.emit('link:cancel')
  }

  async removeDevice (id: string) {
    await this.#request('link:remove', id)
  }

  publishSale (sale: LinkedSale | null, id: string) {
    if (this.isHost() && this.getDeviceById(id)?.connected && this.#socket?.connected) this.#socket.emit('sale:update', id, sale)
  }

  #receive?: (file: File, reply: (ok: boolean) => void, sender: string) => void

  #editor?: string

  bindProduct (editor: string, add: (code: string, target: LinkActions['product:code']['data']['target']) => string) {
    this.#editor = editor
    const stop = this.handleActions(request => {
      if (request.event !== 'product:code' || request.data.editor !== editor) throw new Error('Formulario incorrecto.')
      return add(request.data.code, request.data.target)
    })
    this.#syncContext()
    return () => {
      stop()
      if (this.#editor === editor) this.#editor = undefined
      this.#syncContext()
    }
  }

  #syncContext () {
    const path = location.pathname.replace(/\/$/, '')
    const context = this.#editor ? 'product' : this.#receive ? 'camera'
      : path === '/sales/new' ? 'sale' : path === '/sales' ? 'sales'
        : path === '/products' ? 'products' : path === '/link' ? 'hub' : 'other'

    if (this.isHost() && this.#socket?.connected) this.#socket.emit('link:context', context, this.#editor)
  }

  receivePhotos (receive: (file: File, reply: (ok: boolean) => void, sender: string) => void) {
    this.#receive = receive
    this.#syncContext()
    return () => {
      if (this.#receive !== receive) return
      this.#receive = undefined
      this.#syncContext()
    }
  }

  async sendPhoto (bytes: ArrayBuffer) {
    const host = this.getHost()
    if (!this.isGuest() || !host?.connected || !this.#socket?.connected || (host.context !== 'camera' && host.context !== 'product')) return false
    return await this.#socket.timeout(33000).emitWithAck('link:photo', host.id, bytes).catch(() => false) === true
  }

  async navigate (destination: LinkDestination) {
    const host = this.getHost()
    if (!this.isGuest() || !host?.connected || !this.#socket?.connected) return false
    return await this.#socket.timeout(32000).emitWithAck('link:navigate', { hostId: host.id, destination }).catch(() => false) === true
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
        auth: { persist: true },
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

  async #request (event: 'link:create' | 'link:invite' | 'link:join' | 'link:leave' | 'link:remove' | 'link:ping', value?: string) {
    const socket = this.#socket
    if (!socket?.connected) throw new Error('Sin conexión con Aegis.')
    const reply: LinkReply = await socket.timeout(5000).emitWithAck(event, value)
      .catch(() => { throw new Error('Aegis no respondió. Revisá la conexión.') })
    if (reply.error) throw new Error(reply.error)
    return reply
  }

  #registerListeners (socket: Socket) {
    const update = () => this.#setStatus(socket.active ? 'reconnecting' : 'disconnected')
    socket.on('connect', async () => {
      const key = sessionStorage.getItem(ticketKey)
      if (key) {
        for (let attempt = 0; attempt < 6 && socket.connected; attempt++) {
          if (await socket.timeout(2000).emitWithAck('link:resume', key).catch(() => false)) return
          await new Promise(resolve => setTimeout(resolve, 250))
        }
        if (!socket.connected || this.#session) return
        sessionStorage.removeItem(ticketKey)
      }
      this.#setStatus('connected')
    })
    socket.on('link:photo', (id: string, bytes: ArrayBuffer, reply: (ok: boolean) => void) => {
      if (!this.#receive || !this.isHost() || !this.getDeviceById(id)?.connected) return reply(false)
      this.#receive(new File([bytes], 'link-' + Date.now() + '.jpg', { type: 'image/jpeg' }), reply, id)
    })
    socket.on('link:navigate', (id: string, destination: LinkDestination, reply: (ok: boolean) => void) => {
      if (!this.isHost() || !this.getDeviceById(id)?.connected || !Object.hasOwn(destinations, destination)) return reply(false)
      const kind = destination === 'sale' ? 'sale' : 'navigate'
      const detail = destination === 'sale' ? 'abrir la venta' : 'abrir «' + destinations[destination].label + '»'
      this.#emitter.emit('navigation:request', { guestId: id, kind, destination, detail, reply })
    })
    socket.on('disconnect', () => {
      update()
      this.#setSession(null)
    })
    socket.on('connect_error', update)
    socket.on('link:state', (state: LinkState | null) => {
      if (state?.key) sessionStorage.setItem(ticketKey, state.key)
      else sessionStorage.removeItem(ticketKey)
      this.#setSession(state)
    })
    socket.on('sale:update', (hostId: string, sale: LinkedSale | null) => {
      if (this.isGuest() && this.getHost()?.id === hostId) this.#emitter.emit('sale:update', sale)
    })
    socket.on('link:action', (guestId: string, request: LinkRequest, reply: (response: unknown) => void) => {
      const resolve = () => this.#handlers.get(guestId) ?? this.#handlers.get('*')
      const handler = resolve()
      if (!this.isHost() || !this.getDeviceById(guestId)?.connected || !handler) {
        return reply({ error: 'La acción no está disponible en el anfitrión.' })
      }
      const execute = (ok: boolean) => {
        if (!ok || handler !== resolve() || !this.getDeviceById(guestId)?.connected) return reply({ error: 'Acción no autorizada.' })
        try {
          reply({ value: handler(request) })
        } catch (error) {
          reply({ error: error instanceof Error ? error.message : 'No se pudo realizar la acción.' })
        }
      }
      if (request.event === 'sale:read' || request.event === 'thunder:query') return execute(true)
      if (request.event === 'catalog:scan') {
        this.#emitter.emit('navigation:request', { guestId, kind: 'catalog', detail: 'buscar el código ' + request.data.code + ' en Productos', reply: execute })
        return
      }
      if (request.event === 'product:code') {
        this.#emitter.emit('navigation:request', { guestId, kind: 'code', detail: 'añadir el código ' + request.data.code + (request.data.target === 'MAIN' ? ' como principal' : ' como secundario'), reply: execute })
        return
      }
      const detail = request.event === 'product:scan' ? 'agregar el código ' + request.data.code
        : request.event === 'product:undo' ? 'deshacer la última lectura'
          : 'modificar ' + request.data.ids.length + ' líneas'
      this.#emitter.emit('navigation:request', { guestId, kind: request.event === 'thunder:apply' ? 'edit' : 'scan', detail, reply: execute })
    })
    socket.on('link:ping', (sessionId: string, reply: (ok: boolean) => void) => {
      const peer = this.getDevices()[0]
      if (!peer || sessionId !== this.#session?.id) return reply(false)
      this.#emitter.emit('link:ping', peer)
      reply(true)
    })
  }

  #setSession (state: LinkState | null) {
    const previous = new Map(this.getDevices().map(device => [device.id, device]))
    const wasHost = this.isHost()
    this.#device = state?.device
    this.#session = state?.session
    if (!wasHost && this.isHost()) this.#syncContext()
    const peer = this.getDevices()[0]
    if (this.isConnected()) this.#setStatus(this.isHost() && !peer ? 'waiting' : 'connected')
    this.#emitter.emit('session:change', this.#session)
    for (const device of this.getDevices()) {
      if (!previous.delete(device.id)) this.#emitter.emit('device:connected', device)
    }
    for (const device of previous.values()) this.#emitter.emit('device:disconnected', { ...device, connected: false })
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
