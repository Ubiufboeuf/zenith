import { useEffect, useRef } from 'preact/hooks'
import type { ScanMatch } from '@/lib/sales/scanMatches'
import { formatCurrency } from '@/utils/currencies'

export function ScanChoice ({ code, matches, choose, cancel }: {
  code: string
  matches: ScanMatch[]
  choose: (id: string) => void
  cancel: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} class='modal' aria-label='Elegir artículo' onCancel={cancel}
    onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}>
    <div class='modal-box flex flex-col gap-3 p-4 max-h-[90dvh]'>
      <header>
        <h2 class='font-semibold'>¿Qué artículo querés agregar?</h2>
        <p class='text-sm wrap-anywhere'>Código <b>{code}</b> · {matches.length} coincidencias</p>
      </header>
      <div class='min-h-0 overflow-y-auto grid gap-2'>
        {matches.map(p => <button key={p.id} type='button' class='text-left rounded-lg border border-base-content/20 p-3 hover:border-primary focus-visible:border-primary flex flex-col gap-1 wrap-anywhere'
          onClick={() => choose(p.id)}>
          <strong>{p.title}</strong>
          {p.subtitle && <span class='text-sm'>{p.subtitle}</span>}
          <small>{[p.brand, p.mainCode && 'Principal ' + p.mainCode, 'Stock ' + p.stock].filter(Boolean).join(' · ')}</small>
          <span class='flex flex-wrap items-center justify-between gap-2 w-full'>
            <b>{formatCurrency(p.salePrice, p.saleCurrency)}</b>
            <small class='opacity-70'>ID …{p.id.slice(-8)}</small>
          </span>
        </button>)}
      </div>
      <button type='button' class='btn btn-soft shrink-0' onClick={cancel}>Cancelar</button>
    </div>
  </dialog>
}
