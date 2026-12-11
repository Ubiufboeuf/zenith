import { KPI_DEFINITIONS } from '@/constants/kpiConstants'
import { useKPIStore } from '@/stores/kpiStore'
import { KPICard } from '../ui/kpi/KPICard'
import { KPIMobileCard } from '../ui/kpi/KPIMobileCard'

export function KPIWidget ({ id }: { id: string }) {
  const data = useKPIStore(state => state.kpis[id])
  const definition = KPI_DEFINITIONS[id]

  if (!definition) return null

  return <>
    <KPICard
      {...definition}
      {...data}
      value={data?.value ?? ''}
      isLoading={!data}
    />
    <KPIMobileCard
      {...definition}
      {...data}
      value={data?.value ?? ''}
      isLoading={!data}
    />
  </>
}
