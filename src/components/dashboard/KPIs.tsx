import { useEffect } from 'preact/hooks'
import { KPIWidget } from '../kpi/KPIWidget'
import { getKPIs } from '@/lib/dashboard/kpis'
import { useKPIStore } from '@/stores/kpiStore'

export function KPIs () {
  const setKPIs = useKPIStore(state => state.setKPIs)

  useEffect(() => {
    getKPIs()
      .then(setKPIs)
      .catch(console.error)
  }, [])

  return (
    <div class='h-29.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 flex-wrap items-center gap-4 mobile:gap-2'>
      <KPIWidget id='today-sales' />
      <KPIWidget id='transactions' />
      <KPIWidget id='active-products' />
      <KPIWidget id='clients' />
    </div>
  )
}
