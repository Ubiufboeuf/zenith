import { RequestTime, requestDuration } from '../../link/RequestTime'
import { link } from '@/models/link'
import { useEffect, useRef, useState } from 'preact/hooks'
import { v4 as uuid } from 'uuid'
import type { DraftImage } from '@/lib/products/productDraft'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconPlus, IconTrash, IconChevron } from '@/components/ui/Icons'
import { MAX_PRODUCT_IMAGES } from '@/constants/imageConstants'
import { validateImageFiles } from '@/lib/products/productImageValidation'

export function ImagePreview ({ image, class: className = '' }: { image: DraftImage; class?: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const objectURL = URL.createObjectURL(image.file)
    setUrl(objectURL)
    return () => URL.revokeObjectURL(objectURL)
  }, [image.file])
  return url ? <img src={url} alt={image.file.name} class={className} /> : null
}

interface Props {
  images: DraftImage[]
  error?: string
  onChange: (images: DraftImage[]) => void
}

export function ProductImagesEditor ({ images, error: validationError, onChange }: Props) {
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
    const stop = link.receivePhotos((file, reply) => {
      if (pending.current || !inputRef.current || inputRef.current.matches(':disabled')) return reply(false)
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
      if (!link.getDevices()[0]?.connected) pending.current?.(false)
    })
    return () => { pending.current?.(false); stop(); off() }
  }, [])

  function addImages (files: FileList | File[]) {
    const incoming = Array.from(files)

    if (!incoming.length) return

    const error = validateImageFiles([
      ...images.map(({ file }) => file),
      ...incoming
    ])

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
    if (!selected || destination < 0 || destination >= images.length || destination === index) return
    const ordered = [...images]
    ordered.splice(index, 1)
    ordered.splice(destination, 0, selected)
    setSelectedId(selected.id)
    onChange(ordered)
  }

  function removeImage () {
    if (!selected) return
    const remaining = images.filter((image) => image.id !== selected.id)
    setSelectedId(remaining[Math.min(index, remaining.length - 1)]?.id ?? null)
    setError('')
    onChange(remaining)
  }

  return (
    <div class='flex flex-col gap-3'>
      <div class='flex items-center justify-between'><h2 class='font-semibold'>Imágenes del producto</h2><span class='badge badge-sm badge-soft'>{images.length}</span></div>
      <dialog ref={prompt} aria-label='Foto recibida por Link' class='modal'
        onCancel={() => pending.current?.(false)}>
        {incoming && <div class='modal-box max-w-sm flex flex-col gap-3'>
          <RequestTime deadline={deadline.current} />
          <ImagePreview image={{ file: incoming, id: 'link' }} class='max-h-[50dvh] object-contain' />
          <div class='flex gap-2 justify-end'>
            <button type='button' class='btn btn-ghost' onClick={() => pending.current?.(false)}>Rechazar</button>
            <button type='button' class='btn btn-accent' onClick={() => pending.current?.(Date.now() < deadline.current && !!addImages([incoming]))}>Usar foto</button>
          </div>
        </div>}
      </dialog>
      <input ref={inputRef} type='file' multiple accept='image/jpeg,image/png,image/webp' class='hidden' onChange={(event) => {
        if (event.currentTarget.files) addImages(event.currentTarget.files)
        event.currentTarget.value = ''
      }} />
      { selected && (
        <div class='rounded-lg border border-base-content/15 overflow-hidden'>
          <div class='relative aspect-[4/3] bg-base-200'>
            <ImagePreview key={selected.id} image={selected} class='absolute inset-0 size-full object-contain' />
            { index === 0 && <span class='absolute top-2 left-2 badge badge-primary badge-sm'>Portada</span> }
          </div>
          <div class='flex items-center justify-between gap-1 p-1'>
            <span class='badge badge-sm badge-soft'>{images.length}/{MAX_PRODUCT_IMAGES}</span>
            <div class='flex items-center gap-0.5'>
              <Button fill='ghost' shape='square' size='xs' title='Mover antes' disabled={index === 0} onClick={() => moveImage(index - 1)}><Icon class='size-4'><IconChevron direction='left' /></Icon></Button>
              <Button fill='ghost' shape='square' size='xs' title='Mover después' disabled={index === images.length - 1} onClick={() => moveImage(index + 1)}><Icon class='size-4'><IconChevron direction='right' /></Icon></Button>
              <Button fill='ghost' color='error' shape='square' size='xs' title='Eliminar imagen seleccionada' onClick={removeImage}><Icon class='size-4'><IconTrash /></Icon></Button>
            </div>
          </div>
          <Button
            fill='ghost'
            size='sm'
            class='w-full rounded-none border-t border-base-content/10'
            disabled={index === 0}
            onClick={() => moveImage(0)}
          >
            { index === 0 ? 'Imagen de portada' : 'Establecer como portada' }
          </Button>
        </div>
      ) }
      <div class={selected ? 'grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-0.5' : ''}>
        { images.map((image, i) => (
          <button key={image.id} type='button' title={`${i === 0 ? 'Portada: ' : ''}${image.file.name}`} aria-label={`Seleccionar imagen ${i + 1}: ${image.file.name}`} aria-pressed={image.id === selected?.id} class={`relative aspect-square overflow-hidden rounded-md border bg-base-200 ${image.id === selected?.id ? 'border-primary ring-1 ring-primary' : 'border-base-content/15'}`} onClick={() => setSelectedId(image.id)}>
            <ImagePreview image={image} class='absolute inset-0 size-full object-contain' />
            { i === 0 && <span class='absolute bottom-1 left-1 size-2 bg-primary rounded-full ring-1 ring-base-100' /> }
          </button>
        )) }
        <button type='button' title='Agregar imágenes' aria-label='Agregar imágenes' class={`flex flex-col items-center justify-center gap-2 w-full rounded-lg border border-dashed text-center transition-colors ${selected ? 'aspect-square p-2' : 'p-5'} ${dragging ? 'border-primary bg-primary/10' : 'border-base-content/25 bg-base-200/40 shr:border-primary'}`} onClick={() => inputRef.current?.click()} onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); if (event.dataTransfer) addImages(event.dataTransfer.files) }}>
          <Icon class='size-5 text-primary'><IconPlus /></Icon>
          { !selected && <><span class='text-sm font-semibold'>Agregar imágenes</span><span class='text-xs text-base-content/50'>Arrastra archivos o selecciónalos</span></> }
        </button>
      </div>
      { (error || validationError) && (
        <p class='text-xs text-error'>{error || validationError}</p>
      ) }

      <p class='text-xs text-base-content/50'>
        Imágenes opcionales. JPG, PNG y WebP, hasta 10 MiB por archivo.
        La primera imagen se usa como portada.
      </p>
    </div>
  )
}
