import { useEffect, useState } from 'preact/hooks'
import { link } from '@/models/link'
import type { LinkInvitation } from '@/types/linkTypes'
import { errorMessage } from '@/lib/link/presentation'

export function useLinkInvitation () {
  const [invitation, setInvitation] = useState<LinkInvitation>()
  const [qr, setQR] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setInterval>
    setError('')
    setInvitation(undefined)
    setQR('')

    async function loadCodes () {
      if (!link.isHost()) await link.createSession()
      if (!active) return
      const next = await link.createInvitation()
      if (!active) return
      setInvitation(next)
      function tick () {
        const left = Math.ceil((next.expiresAt - Date.now()) / 1000)
        setSeconds(Math.max(0, left))
        if (left <= 0) setRefresh(value => value + 1)
      }
      tick()
      timer = setInterval(tick, 1000)
      const image = await link.generateQR(next)
      if (active) setQR(image)
    }

    void loadCodes().catch(error => {
      if (active) setError(errorMessage(error))
    })

    return () => {
      active = false
      link.cancelInvitation()
      clearInterval(timer)
    }
  }, [refresh])

  return { invitation, qr, seconds, error, renew: () => setRefresh(n => n + 1) }
}
