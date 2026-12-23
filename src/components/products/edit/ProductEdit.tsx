import { useEffect, useRef, useState } from 'preact/hooks'
import { getProduct, getProductImages, updateProduct } from '@/lib/api'
import { getProductPayload, validateProductDraft } from '@/lib/products/productDraft'
import { productToDraft, productSnapshot } from '@/lib/products/productEdit'
import { publishProductCatalogChange } from '@/lib/products/productCatalogChannel'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { ProductIndividual } from '../new/ProductIndividual'
import { ProductGalleryEditor, type EditableImage } from './ProductGalleryEditor'
import { Icon } from '@/components/ui/Icon'
import { IconSave } from '@/components/ui/Icons'

function Editor ({ product, initialImages }: { product: ProductWithCodes, initialImages: EditableImage[] }) {
  const [initial] = useState(() => productToDraft(product))
  const [draft, setDraft] = useState(initial)
  const [images, setImages] = useState(initialImages)
  const allowLeave = useRef(false)
  const [attempted, setAttempted] = useState(false)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || JSON.stringify(images.map(image => image.id)) !== JSON.stringify(initialImages.map(image => image.id))
  const href = '/products/' + product.id
  const errors = attempted ? validateProductDraft(draft) : {}

  useEffect(() => {
    if (!dirty) return
    function prevent (event: BeforeUnloadEvent) {
      if (allowLeave.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty])

  async function save () {
    if (inFlight.current) return
    setAttempted(true)
    setMessage('')
    if (Object.keys(validateProductDraft(draft)).length) {
      setMessage('Revisá los campos marcados antes de guardar.')
      return
    }
    inFlight.current = true
    setSaving(true)
    try {
      await updateProduct(productSnapshot(product), getProductPayload(draft),
        { before: initialImages.map(image => image.id), after: images.map(image => image.id) },
        images.flatMap(image => image.file ? [{ id: image.id, file: image.file }] : []))
      publishProductCatalogChange(product.id)
      allowLeave.current = true
      window.location.assign(href + '?edited=1')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo confirmar el cambio. Podés reintentar.')
      inFlight.current = false
      setSaving(false)
    }
  }

  return <div class='flex flex-col gap-4 w-full max-w-6xl mx-auto'>
    <header class='flex items-center justify-between gap-3'>
      <h1 class='font-semibold text-xl wrap-anywhere'>Editar {product.title}</h1>
    </header>
    <fieldset disabled={saving} class='min-w-0'>
      <ProductIndividual editing draft={draft} errors={errors}
        onChange={changes => !inFlight.current && setDraft(prev => ({ ...prev, ...changes }))}
        gallery={<ProductGalleryEditor id={product.id} images={images} onChange={next => !inFlight.current && setImages(next)} />} />
    </fieldset>
    <div class='sticky bottom-0 bg-base-200 border-t border-base-content/15 py-3 flex flex-col gap-2 z-10'>
      {message && <p role='alert' class='text-error text-sm whitespace-pre-line'>{message}</p>}
      <div class='flex justify-end gap-2'>
        <button type='button' class='btn btn-ghost' disabled={saving} onClick={() => {
          if (!dirty || window.confirm('¿Descartar los cambios sin guardar?')) {
            allowLeave.current = true
            window.location.assign(href)
          }
        }}>Cancelar</button>
        <button type='button' class='btn btn-primary' disabled={!dirty || saving} onClick={save}>
          <Icon class='size-4'><IconSave /></Icon>{saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </div>
  </div>
}

export function ProductEdit ({ id }: { id: string }) {
  const [product, setProduct] = useState<ProductWithCodes>()
  const [images, setImages] = useState<EditableImage[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    getProduct(id, controller.signal, true).then(result => {
      if (controller.signal.aborted) return
      if (!result) return setError('No se encontró el producto.')
      return getProductImages(id, controller.signal).then(gallery => {
        if (controller.signal.aborted) return
        setImages(gallery.map(({ id }) => ({ id })))
        setProduct(result)
      })
    }).catch(() => {
      if (!controller.signal.aborted) setError('No se pudo cargar el producto.')
    })
    return () => controller.abort()
  }, [id, attempt])

  if (error) return <div class='flex flex-col gap-3 items-center py-12'>
    <p role='alert'>{error}</p>
    <button class='btn btn-sm' onClick={() => setAttempt(value => value + 1)}>Reintentar</button>
    <a class='link' href={'/products/' + id}>Volver al producto</a>
  </div>
  if (!product || !images) return <div class='skeleton w-full h-72' aria-label='Cargando producto' />
  return <Editor key={id} product={product} initialImages={images} />
}
