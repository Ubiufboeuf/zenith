import { useProductLens } from '@/hooks/lens/useProductLens'
import type { ProductLensProps } from '@/types/lensTypes'
import { LensLiveResults } from './lens/LensLiveResults'
import { LensPhotoResults } from './lens/LensPhotoResults'

export type { LensOptions } from '@/types/lensTypes'

export function ProductLens (props: ProductLensProps) {
  const controller = useProductLens(props)

  return props.video
    ? <LensLiveResults controller={controller} options={props} />
    : <LensPhotoResults controller={controller} options={props} />
}
