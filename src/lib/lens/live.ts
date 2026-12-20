import { frame, encode, type Lens, type makeRanker, type Reference } from './engine'

type Rank = ReturnType<typeof makeRanker>
export type Hit = ReturnType<Rank>[number]

// Process at most one frame at a time. Require a repeat before offering an action.
export function observe (engine: Lens, video: HTMLVideoElement, rank: Rank, refs: Reference[], publish: (hit?: Hit) => void) {
  let stopped = false
  let timer: ReturnType<typeof setTimeout>
  let previous = ''
  let visible = ''
  let misses = 0

  async function inspect () {
    try {
      if (!video.videoWidth || video.readyState < 2 || document.hidden) return
      const canvas = frame(video)
      let vector: Float32Array | undefined
      if (refs.length) vector = await engine.embed(await encode(canvas))
      if (stopped) return
      let results = vector ? rank('', vector, refs) : []
      if (!results.length || results[0].similarity < .59 || results[0].score - (results[1]?.score ?? 0) < .08) {
        const text = await engine.read(canvas)
        if (stopped) return
        results = rank(text, vector, refs)
      }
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
      previous = ''
    } finally {
      if (!stopped) timer = setTimeout(inspect, 450)
    }
    if (!stopped && visible && ++misses >= 2) {
      visible = ''
      publish()
    }
  }

  void inspect()
  return () => { stopped = true; clearTimeout(timer) }
}
