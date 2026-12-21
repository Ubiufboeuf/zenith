import { useRef, useState } from 'preact/hooks'
import { link } from '@/models/link'
import type { Destination } from '@/components/products/new/CodeDestination'
import { beep } from '@/lib/link/scanFeedback'

export function useRemoteProductScanner (editor?: string) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [paused, setPaused] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const lock = useRef(false)

  const [pendingCode, setPendingCode] = useState('')
  async function scan (code: string, target?: Destination) {
    if (editor && !target) {
      if (!pendingCode && !lock.current && !paused) setPendingCode(code)
      return
    }
    if (lock.current || paused) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      setMessage(editor
        ? await link.request('product:code', { editor, code, target: target! })
        : await link.request('catalog:scan', { code }))
      setInput('')
      if (open) beep()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar el código.')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }


  return {
    open, input, setInput, paused, setPaused, busy, message, error, pendingCode, setPendingCode, scan,
    start: () => { setOpen(true); setPaused(false) },
    close: () => { setPaused(false); setOpen(false) }
  }
}
