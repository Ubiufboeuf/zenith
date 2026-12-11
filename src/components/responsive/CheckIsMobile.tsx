import { useMediaCheck } from '@/hooks/useMediaCheck'
import { useMobileStore } from '@/stores/mobileStore'

export function CheckIsMobile () {
  const setIsMobile = useMobileStore((state) => state.setIsMobile)
  const isMobile = useMediaCheck('(pointer: coarse) and (hover: none)')
  setIsMobile(isMobile)
}
