import { useEffect, useRef } from 'preact/hooks'
import { CODE_TYPES, type DraftCode } from '@/lib/products/productDraft'

export type Destination = 'MAIN' | DraftCode['type']

export function CodeDestination ({ code, choose, cancel, main }: {
  code: string
  choose: (type: Destination) => void
  cancel: () => void
  main?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} aria-label='Destino del código' class='modal' onCancel={cancel}>
    <div class='modal-box max-w-sm grid gap-3'>
      <h2 class='font-semibold'>¿Dónde querés guardar este código?</h2>
      <code class='bg-base-200 p-3 rounded-lg wrap-anywhere'>{code}</code>
      <button type='button' disabled={!!main?.trim()} class='btn btn-soft' onClick={() => choose('MAIN')}>Principal</button>
      {main?.trim() && <small>Ya hay un principal. Podés intercambiarlo desde la lista.</small>}
      {CODE_TYPES.map(({ id, label }) => <button type='button' key={id} class='btn btn-soft' onClick={() => choose(id)}>Secundario · {label}</button>)}
      <button type='button' class='btn btn-ghost' onClick={cancel}>Cancelar</button>
    </div>
  </dialog>
}
