import { useLayoutEffect, useState } from 'preact/hooks'

export function useMediaCheck (query: string, fallback = false): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia(query).matches
      : fallback
  )

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return

    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)

    media.addEventListener('change', update)
    update()

    return () => media.removeEventListener('change', update)
  }, [query])

  return matches
}
