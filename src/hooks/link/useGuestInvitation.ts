import { useState } from 'preact/hooks'
import { link } from '@/models/link'
import { readToken } from '@/lib/link/invitation'
import { errorMessage } from '@/lib/link/presentation'

export function useGuestInvitation () {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [busy, setBusy] = useState(false)

  async function join (value: string) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await link.joinSession(value)
    } catch (error) {
      setError(errorMessage(error))
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  function scan (value: string) {
    setScanning(false)
    const key = readToken(value)
    if (key) void join(key)
    else setError('Ese QR no es una invitación de Zenith Link.')
  }

  function enterCode (value: string) {
    setCode(value)
    setError('')
    if (value.length === 6) void join(value)
  }

  return { code, error, scanning, busy, join, scan, enterCode, setScanning }
}
