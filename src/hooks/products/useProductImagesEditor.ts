import { link } from '@/models/link'
import { useEffect, useRef, useState } from 'preact/hooks'
import { v4 as uuid } from 'uuid'
import type { DraftImage } from '@/lib/products/productDraft'
import { validateEditorImages, type ExistingProductImage } from '@/lib/products/productEditorImages'
import { requestDuration } from '@/constants/linkConstants'

export interface ProductImagesEditorProps<T extends ExistingProductImage = never> {
  images: (DraftImage | T)[]
  error?: string
  onChange: (images: (DraftImage | T)[]) => void
}

export function useProductImagesEditor<T extends ExistingProductImage = never> ({ images, onChange }: ProductImagesEditorProps<T>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const selected = images.find((image) => image.id === selectedId) ?? images[0]
  const index = selected ? images.indexOf(selected) : -1

  const prompt = useRef<HTMLDialogElement>(null)
  const deadline = useRef(0)
  const [incoming, setIncoming] = useState<File>()
  useEffect(() => {
    if (incoming) prompt.current?.showModal()
    else prompt.current?.close()
  }, [incoming])

  const pending = useRef<((ok: boolean) => void) | undefined>(undefined)
  useEffect(() => {
    let sender = ''
    const stop = link.receivePhotos((file, reply, id) => {
      if (pending.current || !inputRef.current || inputRef.current.matches(':disabled')) return reply(false)
      sender = id
      deadline.current = Date.now() + requestDuration
      const timer = setTimeout(() => pending.current?.(false), requestDuration)
      pending.current = accepted => {
        clearTimeout(timer)
        pending.current = undefined
        setIncoming(undefined)
        reply(accepted)
      }
      setIncoming(file)
    })
    const off = link.on('session:change', () => {
      if (!link.getDeviceById(sender)?.connected) pending.current?.(false)
    })
    return () => { pending.current?.(false); stop(); off() }
  }, [])

  function addImages (files: FileList | File[]) {
    const incoming = Array.from(files)

    if (!incoming.length || inputRef.current?.matches(':disabled')) return

    const error = validateEditorImages(images, incoming)

    if (error) {
      setError(error)
      return
    }

    const added = incoming.map((file) => ({
      id: uuid(),
      file
    }))

    setError('')

    if (!selected) setSelectedId(added[0].id)

    onChange([...images, ...added])
    return true
  }

  function moveImage (destination: number) {
    if (inputRef.current?.matches(':disabled') || !selected || destination < 0 || destination >= images.length || destination === index) return
    const ordered = [...images]
    ordered.splice(index, 1)
    ordered.splice(destination, 0, selected)
    setSelectedId(selected.id)
    onChange(ordered)
  }

  function removeImage () {
    if (inputRef.current?.matches(':disabled') || !selected) return
    const remaining = images.filter((image) => image.id !== selected.id)
    setSelectedId(remaining[Math.min(index, remaining.length - 1)]?.id ?? null)
    setError('')
    onChange(remaining)
  }


  function rejectPhoto () {
    pending.current?.(false)
  }

  function acceptPhoto () {
    if (incoming) pending.current?.(Date.now() < deadline.current && !!addImages([incoming]))
  }

  return { inputRef, selected, index, dragging, setDragging, setSelectedId, error, prompt, deadline, incoming, addImages, moveImage, removeImage, rejectPhoto, acceptPhoto }
}

export type ProductImagesController = ReturnType<typeof useProductImagesEditor<ExistingProductImage>>
