import type { KPIData } from '@/types/ui/kpiTypes'
import { sleep } from '@/utils/time'

const mocks: Record<string, KPIData> = {
  'today-sales': {
    value: 'U$S 2.100,00',
    trend: {
      label: '+12.5%',
      sentiment: 'positive'
    }
  },
  'transactions': {
    value: '3',
    trend: {
      label: '2 menos que ayer',
      sentiment: 'negative'
    }
  },
  'active-products': {
    value: '12',
    subtext: '/ 30',
    trend: {
      label: '3 bajo stock',
      sentiment: 'warning'
    }
  },
  'clients': {
    value: '6',
    trend: {
      label: '+0 esta semana',
      sentiment: 'neutral'
    }
  }
}

export async function getKPIs () {
  await sleep(1000)

  return mocks
}
