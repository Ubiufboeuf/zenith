import { useEffect, useState } from 'preact/hooks'
import { link } from '@/models/link'
import type { LinkDevice, LinkRole, LinkStatus } from '@/types/linkTypes'
import { readToken } from '@/lib/link/invitation'

export function useLinkSession () {
  const [selected, setSelected] = useState<LinkRole>('host')
  const [token, setToken] = useState<string>()
  const [status, setStatus] = useState<LinkStatus>('disconnected')
  const [peer, setPeer] = useState<LinkDevice>()
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    const key = readToken(location.href)
    if (key) {
      setToken(key)
      setSelected('guest')
      history.replaceState(history.state, '', location.pathname + location.search)
    }
    const off = link.on('status:change', setStatus)
    const unsubscribe = link.on('session:change', () => {
      const other = link.getDevices()[0]
      setPeer(other)
      if (other) {
        setToken(undefined)
        setSelected(link.isGuest() ? 'guest' : 'host')
      }
    })
    if (link.isGuest()) setSelected('guest')
    setPeer(link.getDevices()[0])
    setStatus(link.getStatus())
    link.connect()
    return () => {
      off()
      unsubscribe()
      link.disconnect()
    }
  }, [])

  async function switchRole () {
    setChanging(true)
    setSelected(selected === 'host' ? 'guest' : 'host')
    setToken(undefined)
    try {
      if (link.isConnected()) await link.leaveSession()
    } catch {
      link.disconnect()
      link.connect()
    } finally {
      setChanging(false)
    }
  }

  return { selected, token, status, peer, changing, switchRole, reconnect: () => link.connect() }
}
