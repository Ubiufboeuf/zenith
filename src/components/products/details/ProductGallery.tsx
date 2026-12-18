import { useEffect, useRef, useState } from 'preact/hooks'
import { API_URL } from '@/constants/envConstants'
import { useProductImages } from '@/hooks/products/useProductImages'
import { Icon } from '@/components/ui/Icon'
import { IconPackage, IconChevron } from '@/components/ui/Icons'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

interface Props {
  id: string
  title?: string
}

export function ProductGallery ({ id, title }: Props) {
  const { images, loading, error, retry } = useProductImages(id)

  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loadedImage, setLoadedImage] = useState<string | null>(null)
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const [imageAttempt, setImageAttempt] = useState(0)
  const [viewing, setViewing] = useState(false)

  const thumbnailsRef = useRef<HTMLDivElement>(null)

  const endpoint = `${API_URL}/products/${encodeURIComponent(id)}/images`
  const selectedImage = images[selectedIndex]

  const imageUrl = selectedImage
    ? `${endpoint}/${selectedImage.id}`
    : ''

  useEffect(() => {
    const container = thumbnailsRef.current
    const thumbnail = container?.children[selectedIndex]

    if (!container || !(thumbnail instanceof HTMLElement)) return

    const left = thumbnail.offsetLeft
    const right = left + thumbnail.offsetWidth

    if (left < container.scrollLeft) {
      container.scrollTo({
        left,
        behavior: 'smooth'
      })
    } else if (right > container.scrollLeft + container.clientWidth) {
      container.scrollTo({
        left: right - container.clientWidth,
        behavior: 'smooth'
      })
    }
  }, [selectedIndex, images])

  function selectImage (index: number) {
    if (index === selectedIndex || !images[index]) return

    setLoadedImage(null)
    setFailedImage(null)
    setSelectedIndex(index)
  }

  function moveImage (direction: number) {
    if (images.length < 2) return

    selectImage((selectedIndex + direction + images.length) % images.length)
  }

  function retryImage () {
    setFailedImage(null)
    setLoadedImage(null)
    setImageAttempt((value) => value + 1)
  }

  return (
    <section
      class='flex flex-col gap-3 min-w-0 lg:sticky lg:top-20 lg:self-start'
      aria-label='Galería del producto'
      aria-busy={loading}
      onKeyDown={(event) => {
        if (viewing || images.length < 2) return
        if (event.ctrlKey || event.altKey || event.metaKey) return

        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          moveImage(-1)
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault()
          moveImage(1)
        }
      }}
    >
      <div class='group relative flex items-center justify-center aspect-square w-full max-h-[55dvh] lg:max-h-[min(55dvh,calc(100dvh-12rem))] overflow-hidden rounded-2xl bg-base-100 border border-base-content/10'>
        {loading ? (
          <div class='skeleton absolute inset-0 rounded-none' />
        ) : error ? (
          <div class='flex flex-col items-center gap-3 p-6 text-center'>
            <Icon class='size-12 text-base-content opacity-25'>
              <IconPackage />
            </Icon>

            <span class='text-sm text-base-content/60'>
              No se pudieron cargar las imágenes
            </span>

            <button
              type='button'
              class='btn btn-ghost btn-sm'
              onClick={retry}
            >
              Reintentar
            </button>
          </div>
        ) : !selectedImage ? (
          <div class='flex flex-col items-center justify-center gap-3'>
            <Icon class='size-20 text-base-content opacity-15'>
              <IconPackage />
            </Icon>

            <span class='text-sm text-base-content/40'>
              Sin imágenes
            </span>
          </div>
        ) : (
          <>
            {failedImage === selectedImage.id ? (
              <div class='flex flex-col items-center gap-3'>
                <Icon class='size-12 text-base-content opacity-25'>
                  <IconPackage />
                </Icon>

                <span class='text-sm text-base-content/60'>
                  No se pudo cargar la imagen
                </span>

                <button
                  type='button'
                  class='btn btn-ghost btn-sm'
                  onClick={retryImage}
                >
                  Reintentar
                </button>
              </div>
            ) : (
              <>
                {loadedImage !== selectedImage.id && (
                  <div class='absolute inset-0 flex items-center justify-center'>
                    <LoadingSpinner />
                  </div>
                )}

                <button
                  type='button'
                  class='absolute inset-0 flex items-center justify-center p-5 sm:p-8 cursor-zoom-in rounded-[inherit] focus-visible:-outline-offset-2'
                  aria-label='Ampliar imagen'
                  onClick={() => {
                    if (loadedImage === selectedImage.id) {
                      setViewing(true)
                    }
                  }}
                >
                  <img
                    key={`${selectedImage.id}-${imageAttempt}`}
                    src={imageUrl}
                    alt={title ?? 'Imagen del producto'}
                    draggable={false}
                    decoding='async'
                    class={`size-full object-contain rounded-[inherit] transition-opacity duration-200 ${
                      loadedImage === selectedImage.id
                        ? 'opacity-100'
                        : 'opacity-0'
                    }`}
                    onLoad={() => setLoadedImage(selectedImage.id)}
                    onError={() => setFailedImage(selectedImage.id)}
                  />
                </button>
              </>
            )}

            {images.length > 1 && (
              <>
                <button
                  type='button'
                  aria-label='Imagen anterior'
                  class='btn btn-circle btn-sm absolute left-3 top-1/2 -translate-y-1/2 bg-base-100/90 shadow-sm border-base-content/10 pointer-fine:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity'
                  onClick={() => moveImage(-1)}
                >
                  <Icon class='size-4'>
                    <IconChevron direction='left' />
                  </Icon>
                </button>

                <button
                  type='button'
                  aria-label='Imagen siguiente'
                  class='btn btn-circle btn-sm absolute right-3 top-1/2 -translate-y-1/2 bg-base-100/90 shadow-sm border-base-content/10 pointer-fine:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity'
                  onClick={() => moveImage(1)}
                >
                  <Icon class='size-4'>
                    <IconChevron direction='right' />
                  </Icon>
                </button>

                <span class='absolute bottom-3 right-3 rounded-lg bg-base-200/90 px-2.5 py-1 text-xs text-base-content/70 tabular-nums pointer-events-none'>
                  {selectedIndex + 1} / {images.length}
                </span>
              </>
            )}
          </>
        )}
      </div>

      {loading ? (
        <div class='flex gap-2 overflow-hidden'>
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} class='skeleton size-16 sm:size-18 shrink-0 rounded-xl' />
          ))}
        </div>
      ) : images.length > 1 && (
        <div
          ref={thumbnailsRef}
          class='relative flex gap-2 overflow-x-auto pb-1'
        >
          {images.map((image, index) => (
            <button
              key={image.id}
              type='button'
              aria-label={`Ver imagen ${index + 1}`}
              aria-pressed={selectedIndex === index}
              class={`relative shrink-0 flex items-center justify-center size-16 sm:size-18 rounded-xl border-2 bg-base-100 overflow-hidden p-1.5 transition-colors cursor-pointer ${
                selectedIndex === index
                  ? 'border-primary'
                  : 'border-transparent shr:border-base-content/20'
              }`}
              onClick={() => selectImage(index)}
            >
              <Icon class='absolute size-6 text-base-content opacity-20'>
                <IconPackage />
              </Icon>

              <img
                src={`${endpoint}/${image.id}/thumbnail`}
                alt=''
                draggable={false}
                decoding='async'
                class='relative size-full object-contain bg-base-100'
                onError={(event) => {
                  event.currentTarget.hidden = true
                }}
              />
            </button>
          ))}
        </div>
      )}

      {viewing && selectedImage && (
        <ImageViewer
          key={selectedImage.id}
          src={imageUrl}
          alt={title ?? 'Imagen del producto'}
          onClose={() => setViewing(false)}
        />
      )}
    </section>
  )
}
