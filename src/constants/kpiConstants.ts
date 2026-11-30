import type { KPIDefinition } from '@/types/ui/kpiTypes'
import {
  IconCart,
  IconDollar,
  IconPackage,
  IconUsers
} from '@/components/ui/Icons'

export const KPI_DEFINITIONS: Record<string, KPIDefinition> = {
  'today-sales': {
    id: 'today-sales',
    title: 'Ventas de hoy',
    color: 'accent',
    icon: IconDollar
  },
  'transactions': {
    id: 'transactions',
    title: 'Transacciones',
    color: 'primary',
    icon: IconCart
  },
  'active-products': {
    id: 'active-products',
    title: 'Productos activos',
    color: 'secondary',
    icon: IconPackage
  },
  'clients': {
    id: 'clients',
    title: 'Clientes',
    color: 'info',
    icon: IconUsers
  }
}
