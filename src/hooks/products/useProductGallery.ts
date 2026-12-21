import { useEffect, useRef, useState } from 'preact/hooks'
import { API_URL } from '@/constants/envConstants'
import { useProductImages } from '@/hooks/products/useProductImages'

export function useProductGallery (id: string) {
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


  return { images, loading, error, retry, selectedIndex, selectedImage, loadedImage, setLoadedImage, failedImage, setFailedImage, imageAttempt, viewing, setViewing, thumbnailsRef, endpoint, imageUrl, selectImage, moveImage, retryImage }
}
