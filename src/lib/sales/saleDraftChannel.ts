export type SaleDraftEvent =
  { type: 'created', draftId: string } |
  { type: 'updated', draftId: string } |
  { type: 'deleted', draftId: string } |
  { type: 'operation-changed', draftId: string } |
  { type: 'completed', draftId: string, saleId: string }

const CHANNEL_NAME = 'zenith:sales:drafts'
type Listener = (event: SaleDraftEvent) => void

const listeners = new Set<Listener>()
let channel: BroadcastChannel | undefined

function dispatch (event: SaleDraftEvent) {
  for (const listener of listeners) {
    try {
      listener(event)
    } catch (error) {
      console.error(error)
    }
  }
}

function getChannel () {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return

  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = (event: MessageEvent<SaleDraftEvent>) => dispatch(event.data)
  }

  return channel
}

export function publishSaleDraftEvent (event: SaleDraftEvent): void {
  dispatch(event)

  try {
    getChannel()?.postMessage(event)
  } catch (error) {
    console.error(error)
  }
}

export function subscribeToSaleDraftEvents (listener: Listener): () => void {
  listeners.add(listener)

  try {
    getChannel()
  } catch (error) {
    console.error(error)
  }

  return () => {
    listeners.delete(listener)
  }
}
