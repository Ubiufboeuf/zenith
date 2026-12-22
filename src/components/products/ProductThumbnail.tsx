import { useSettings } from '@/stores/settingsStore'
import { useState } from 'preact/hooks'
import { API_URL } from '@/constants/envConstants'
import { Icon } from '../ui/Icon'
import { IconPackage } from '../ui/Icons'
import { ImageViewer } from '../ui/ImageViewer'

interface Props {
  productId: string
  imageId?: string | null
}

export function ProductThumbnail ({ productId, imageId }: Props) {
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const [viewing, setViewing] = useState(false)

  const visible = useSettings(state => state.thumbnails)
  if (!visible) return null

  const imageUrl = `${API_URL}/products/${productId}/images/${imageId}`

  return (
    <>
      <div class='size-10 shrink-0 rounded-md overflow-hidden bg-base-200 flex items-center justify-center'>
        { imageId && failedImage !== imageId ? (
          <button
            type='button'
            class='size-full cursor-zoom-in rounded-[inherit] focus-visible:-outline-offset-2'
            aria-label='Ampliar imagen del producto'
            onClick={(event) => {
              event.stopPropagation()
              setViewing(true)
            }}
          >
            <img
              key={imageId}
              src={`${imageUrl}/thumbnail`}
              alt=''
              width={40}
              height={40}
              loading='lazy'
              decoding='async'
              draggable={false}
              class='size-full object-contain rounded-[inherit]'
              onError={() => setFailedImage(imageId)}
            />
          </button>
        ) : (
          <Icon class='size-5 text-base-content opacity-30'>
            <IconPackage />
          </Icon>
        ) }
      </div>

      { viewing && imageId && (
        <ImageViewer
          key={imageId}
          src={imageUrl}
          alt='Imagen de portada del producto'
          onClose={() => setViewing(false)}
        />
      ) }
    </>
  )
}
