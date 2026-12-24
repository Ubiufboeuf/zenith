import { useState } from 'preact/hooks'
import { link } from '@/models/link'
import { errorMessage } from '@/lib/link/presentation'

export function useLinkDisconnect () {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function leave (id?: string) {
    setBusy(true)
    setMessage('')
    try {
      if (id) await link.removeDevice(id)
      else await link.leaveSession()
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return { message, busy, leave }
}
