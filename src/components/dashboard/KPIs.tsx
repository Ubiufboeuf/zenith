import { sync } from '@/lib/sync'
import { useEffect } from 'preact/hooks'
import { KPIWidget } from '../kpi/KPIWidget'
import { getKPIs, formatKPIs } from '@/lib/dashboard/kpis'
import { useKPIStore } from '@/stores/kpiStore'

export function KPIs () {

  useEffect(() => {
    let disposed = false
    let pending = false
    let request: AbortController | undefined
    let timer: ReturnType<typeof setTimeout> | undefined

    function refresh () {
      if (disposed || document.visibilityState !== 'visible') return
      pending = true
      if (request || timer) return
      timer = setTimeout(() => {
        timer = undefined
        if (disposed || !pending) return
        pending = false
        const controller = new AbortController()
        request = controller
        getKPIs(controller.signal)
          .then(data => { if (!disposed) useKPIStore.setState({ dashboard: data, kpis: formatKPIs(data) }) })
          .catch(error => { if (!controller.signal.aborted) console.error(error) })
          .finally(() => {
            request = undefined
            if (pending) refresh()
          })
      }, 1000)
    }
    const unsubscribe = sync.subscribeChanges(refresh)
    const interval = setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      disposed = true
      request?.abort()
      clearTimeout(timer)
      unsubscribe()
      clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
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
