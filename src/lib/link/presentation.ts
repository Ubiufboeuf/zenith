import type { LinkStatus } from '@/types/linkTypes'

export const statusText: Record<LinkStatus, string> = {
  disconnected: 'Sin conexión',
  connecting: 'Conectando con Aegis',
  reconnecting: 'Reconectando con Aegis',
  connected: 'Aegis conectado',
  waiting: 'Esperando un huésped'
}

export function errorMessage (error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo completar la operación.'
}
