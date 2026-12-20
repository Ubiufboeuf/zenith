import { frame, encode, type Lens, type makeRanker, type Reference } from './engine'

type Rank = ReturnType<typeof makeRanker>
export type Hit = ReturnType<Rank>[number]

// Process at most one frame at a time. Require a repeat before offering an action.
export function observe (engine: Lens, video: HTMLVideoElement, rank: Rank, refs: Reference[], publish: (hit?: Hit) => void, report: (message: string) => void) {
  const controller = new AbortController()
  let stopped = false
  let timer: ReturnType<typeof setTimeout>
  let previous = ''
  let visible = ''
  let misses = 0

  async function inspect () {
    try {
      if (!video.videoWidth || video.readyState < 2 || document.hidden) return
      const canvas = frame(video)
      const data = await engine.search(await encode(canvas), controller.signal)
      if (stopped) return
      report(data.failed ? 'Algunas fotos del catálogo no están disponibles.' : '')
      const results = rank(data.text, data.vector, refs, data.matches)
      const [top, second] = results
      if (top && top.score >= .42 && top.score - (second?.score ?? 0) >= .06) {
        if (top.product.id === previous) {
          if (visible !== previous) publish(top)
          visible = previous
          misses = 0
          return
        }
        previous = top.product.id
      } else previous = ''
    } catch {
      if (stopped) return
      report('No se pudo consultar Aegis. Reintentando…')
      publish()
      visible = ''
      previous = ''
    } finally {
      if (!stopped) timer = setTimeout(inspect, 1250)
    }
    if (!stopped && visible && ++misses >= 2) {
      visible = ''
      publish()
    }
  }

  void inspect()
  return () => { stopped = true; controller.abort(); clearTimeout(timer) }
}
