import { useEffect, useState } from 'preact/hooks'

import { requestDuration } from '@/constants/linkConstants'

export { requestDuration } from '@/constants/linkConstants'

export function RequestTime ({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [deadline])
  const left = Math.max(0, deadline - now)
  return <div class='grid gap-1 text-sm tabular-nums'>
    <span>{left ? 'Vence en ' + Math.ceil(left / 1000) + ' s' : 'Solicitud vencida'}</span>
    <progress aria-label='Tiempo restante' class={'progress w-full ' + (left <= 5000 ? 'progress-warning' : 'progress-accent')} value={left} max={requestDuration} />
  </div>
}
