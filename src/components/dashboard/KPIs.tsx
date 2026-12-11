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
    <div class='grid auto-rows-29.5 mobile:auto-rows-18 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4'>
      <KPIWidget id='today-sales' />
      <KPIWidget id='transactions' />
      <KPIWidget id='active-products' />
      <KPIWidget id='clients' />
    </div>
  )
}
