import { v4 as uuid } from 'uuid'
import { CODE_TYPES, type DraftCode } from '@/lib/products/productDraft'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconPlus, IconScan, IconTrash } from '@/components/ui/Icons'

interface Props {
  codes: DraftCode[]
  onChange: (codes: DraftCode[]) => void
  error?: string
}

export function ProductCodesEditor ({ codes, onChange, error }: Props) {
  function addCode () {
    onChange([...codes, { id: uuid(), code: '', type: 'BARCODE_INTERNAL' }])
  }

  function updateCode (id: string, changes: Partial<DraftCode>) {
    onChange(codes.map((code) => code.id === id ? { ...code, ...changes } : code))
  }

  function removeCode (id: string) {
    onChange(codes.filter((code) => code.id !== id))
  }

  return (
    <div class='flex flex-col gap-3'>
      <div class='flex items-center justify-between gap-3'>
        <div class='flex items-center gap-2 font-semibold'><Icon class='size-5'><IconScan /></Icon>Códigos secundarios <span class='badge badge-sm badge-soft'>{codes.length}</span></div>
        <Button fill='ghost' size='sm' onClick={addCode}><Icon class='size-4'><IconPlus /></Icon>Agregar</Button>
      </div>
      { !codes.length && <div class='rounded-lg border border-dashed border-base-content/20 p-4 text-sm text-base-content/55'>Sin códigos secundarios. Puedes agregar referencias internas o del proveedor.</div> }
      { codes.map((code, index) => (
        <div key={code.id} class='grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center sm:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_auto]'>
          <input class='input input-sm w-full min-w-0' aria-label={`Código ${index + 1}`} placeholder='Escanea o ingresa el código' value={code.code} onInput={(event) => updateCode(code.id, { code: event.currentTarget.value })} />
          <select class='select select-sm w-full min-w-0 row-start-2 col-span-2 sm:row-start-auto sm:col-span-1' aria-label={`Tipo de código ${index + 1}`} value={code.type} onChange={(event) => {
            const type = CODE_TYPES.find((item) => item.id === event.currentTarget.value)
            if (type) updateCode(code.id, { type: type.id })
          }}>
            { CODE_TYPES.map(({ id, label }) => <option key={id} value={id}>{label}</option>) }
          </select>
          <Button fill='ghost' color='error' shape='square' size='sm' title='Eliminar código' onClick={() => removeCode(code.id)}><Icon class='size-4'><IconTrash /></Icon></Button>
        </div>
      )) }
      { error && <span class='text-xs text-error'>{error}</span> }
    </div>
  )
}
