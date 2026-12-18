import { useEffect, useRef, useState } from 'preact/hooks'

type ClipboardStatus = 'idle' | 'copying' | 'success' | 'error'

export function useClipboard (duration = 1200) {
  const [status, setStatus] = useState<ClipboardStatus>('idle')

  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const request = useRef(0)

  useEffect(() => {
    return () => {
      request.current++

      if (timeout.current) {
        clearTimeout(timeout.current)
      }
    }
  }, [])

  async function copy (value: string) {
    const current = ++request.current

    if (timeout.current) {
      clearTimeout(timeout.current)
    }

    setStatus('copying')

    try {
      await navigator.clipboard.writeText(value)

      if (current !== request.current) return

      setStatus('success')
    } catch {
      if (current !== request.current) return

      setStatus('error')
    }

    timeout.current = setTimeout(() => {
      setStatus('idle')
    }, duration)
  }

  return {
    copy,
    status,
    copying: status === 'copying',
    copied: status === 'success',
    failed: status === 'error'
  }
}
