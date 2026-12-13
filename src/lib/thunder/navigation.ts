import { createLake } from '@mangufaf/lake'
import type { NavigationResult } from './types'

// Solo rutas que existen en Zenith. No se ofrecen módulos todavía sin implementar.
const pages = [
  { id: 'dashboard', title: 'Dashboard', description: 'Inicio y resumen del negocio', href: '/', keywords: 'inicio panel principal estadísticas' },
  { id: 'new-sale', title: 'Nueva venta', description: 'Abrir el espacio de venta', href: '/sales/new', keywords: 'crear vender cobrar facturar caja' },
  { id: 'sales', title: 'Ventas', description: 'Consultar historial de ventas', href: '/sales', keywords: 'historial tickets comprobantes transacciones' },
  { id: 'products', title: 'Productos', description: 'Consultar el catálogo de productos', href: '/products', keywords: 'artículos catálogo inventario stock' }
]

const lake = createLake({
  indexed: [{ origin: 'navigation', items: pages }],
  fields: ['title', 'description', 'keywords'],
  weights: { title: 15, description: 3, keywords: 6 }
})

export async function searchNavigation (query: string): Promise<NavigationResult[]> {
  if (!query) return pages.map(toResult)
  if (!lake) return []

  const matches = await lake.query(query)

  return matches.flatMap(({ item }) => {
    const page = pages.find((page) => page.id === item.id)
    return page ? [toResult(page)] : []
  })
}

function toResult ({ id, title, description, href }: typeof pages[number]): NavigationResult {
  return { kind: 'navigation', id: `navigation:${id}`, title, description, href }
}
