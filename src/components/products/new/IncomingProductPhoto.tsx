import type { ProductImagesController } from '@/hooks/products/useProductImagesEditor'
import { RequestTime } from '@/components/link/RequestTime'
import { ImagePreview } from './ImagePreview'

export function IncomingProductPhoto ({ controller }: { controller: ProductImagesController }) {
  const { prompt, deadline, incoming, rejectPhoto, acceptPhoto } = controller

  return (
    <dialog ref={prompt} aria-label='Foto recibida por Link' class='modal'
      onCancel={rejectPhoto}>
      {incoming && <div class='modal-box max-w-sm flex flex-col gap-3'>
        <RequestTime deadline={deadline.current} />
        <ImagePreview image={{ file: incoming, id: 'link' }} class='max-h-[50dvh] object-contain' />
        <div class='flex gap-2 justify-end'>
          <button type='button' class='btn btn-ghost' onClick={rejectPhoto}>Rechazar</button>
          <button type='button' class='btn btn-accent' onClick={acceptPhoto}>Usar foto</button>
        </div>
      </div>}
    </dialog>
  )
}
