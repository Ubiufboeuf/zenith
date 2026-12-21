import { LinkButton } from '../ui/LinkButton'
import { createPortal } from 'preact/compat'
import { Icon } from '../ui/Icon'
import { IconConnection } from '../ui/Icons'
import { useLinkPresence } from '@/hooks/link/useLinkPresence'
import { LinkRequest } from './LinkRequest'

export { grant, openSale, policy } from '@/lib/link/permissions'
export { Permissions } from './Permissions'

export function LinkPresence () {
  const controller = useLinkPresence()
  const { slot, peer } = controller
  const label = peer ? 'Link · ' + (peer.connected ? peer.name : 'Reconectando') : 'Link'

  return <>
    {slot && createPortal(<LinkButton href='/link' size='sm' fill='soft' color={peer ? peer.connected ? 'accent' : 'warning' : undefined}>
      <Icon class='size-4'><IconConnection /></Icon>
      <span title={label}>Link</span>
    </LinkButton>, slot)}
    <LinkRequest controller={controller} />
  </>
}
