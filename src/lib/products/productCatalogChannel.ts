import { waterfall } from '@/models/emitter'

const CHANNEL_NAME = 'zenith:products:catalog'

let channel: BroadcastChannel | undefined

function getChannel () {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return

  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME)

    channel.onmessage = (event: MessageEvent<string>) => {
      if (typeof event.data !== 'string') return

      waterfall.emit('products:changed', event.data)
    }
  }

  return channel
}

export function publishProductCatalogChange (id: string): void {
  try {
    waterfall.emit('products:changed', id)
  } catch (error) {
    console.error(error)
  }

  try {
    getChannel()?.postMessage(id)
  } catch (error) {
    console.error(error)
  }
}

export function subscribeToProductCatalogChanges (listener: (id: string) => void): () => void {
  const unsubscribe = waterfall.on('products:changed', listener)

  try {
    getChannel()
  } catch (error) {
    console.error(error)
  }

  return unsubscribe
}
