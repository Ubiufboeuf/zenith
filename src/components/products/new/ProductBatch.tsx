import { useRef, useState } from 'preact/hooks'
import type { TargetedKeyboardEvent, TargetedEvent } from 'preact'
import { CURRENCIES } from '@/constants/currencyConstants'
import { BATCH_FIELDS, importProducts, parseDelimited } from '@/lib/products/productImport'
import { createProductDraft, duplicateProductDraft, isEmptyDraft, type DraftErrors, type ProductDraft } from '@/lib/products/productDraft'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconPlus, IconTrash, IconDownload, IconScan, IconCheck, IconAlert } from '@/components/ui/Icons'
import { ImagePreview } from './ProductImagesEditor'

interface Props {
  drafts: ProductDraft[]
  errors: Map<string, DraftErrors>
  showErrors: boolean
  onChange: (drafts: ProductDraft[] | ((previous: ProductDraft[]) => ProductDraft[])) => void
  onEdit: (id: string, kind: 'codes' | 'images') => void
}

export function ProductBatch ({ drafts, errors, showErrors, onChange, onEdit }: Props) {
  const [selected, setSelected] = useState<string[]>([])
  const [importError, setImportError] = useState('')
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const active = drafts.filter((draft) => !isEmptyDraft(draft))
  const valid = active.filter((draft) => !Object.keys(errors.get(draft.id) ?? {}).length).length
  const selection = selected.filter((id) => drafts.some((draft) => draft.id === id))

  function updateDraft (id: string, changes: Partial<ProductDraft>) {
    onChange(drafts.map((draft) => draft.id === id ? { ...draft, ...changes } : draft))
  }

  function focusCell (row: number, column: number) {
    requestAnimationFrame(() => tableRef.current?.querySelector<HTMLElement>(`[data-cell='${row}:${column}']`)?.focus())
  }

  function addRow () {
    onChange([...drafts, createProductDraft()])
    focusCell(drafts.length, 0)
  }

  function removeRows (ids: string[]) {
    const remaining = drafts.filter((draft) => !ids.includes(draft.id))
    onChange(remaining.length ? remaining : [createProductDraft()])
    setSelected((previous) => previous.filter((id) => !ids.includes(id)))
  }

  function duplicateRows () {
    const copies = drafts.filter((draft) => selection.includes(draft.id)).map(duplicateProductDraft)
    onChange([...drafts, ...copies])
    setSelected(copies.map((draft) => draft.id))
    focusCell(drafts.length, 0)
  }

  function navigate (event: TargetedKeyboardEvent<HTMLInputElement | HTMLSelectElement>, row: number, column: number) {
    if (event.key !== 'Enter' && !(event.key === 'Tab' && !event.shiftKey && column === BATCH_FIELDS.length - 1)) return
    event.preventDefault()
    const nextRow = row + (event.key === 'Enter' && event.shiftKey ? -1 : 1)
    if (nextRow < 0) return
    if (nextRow === drafts.length) onChange([...drafts, createProductDraft()])
    focusCell(nextRow, event.key === 'Tab' ? 0 : column)
  }

  function paste (event: ClipboardEvent, row: number, column: number) {
    const text = event.clipboardData?.getData('text/plain') ?? ''
    if (!text.includes('\t') && !text.includes('\n')) return
    event.preventDefault()
    try {
      const cells = parseDelimited(text, '\t')
      const next = [...drafts]
      cells.forEach((values, rowOffset) => {
        const rowIndex = row + rowOffset
        const draft = { ...(next[rowIndex] ?? createProductDraft()) }
        values.forEach((value, columnOffset) => {
          const field = BATCH_FIELDS[column + columnOffset]?.key
          if (field) draft[field] = field.endsWith('Currency') ? value.trim().toUpperCase() : value
        })
        next[rowIndex] = draft
      })
      onChange(next)
      setImportError('')
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'No se pudieron pegar las celdas')
    }
  }

  async function importFile (event: TargetedEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setImporting(true)
    setImportError('')
    try {
      const imported = await importProducts(file)
      if (!imported.length) throw new Error('La planilla no contiene productos')
      onChange((previous) => [...previous.filter((draft) => !isEmptyDraft(draft)), ...imported])
      setSelected([])
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'No se pudo importar la planilla')
    } finally {
      setImporting(false)
    }
  }

  function downloadTemplate () {
    const header = 'Título;Código principal;Subtítulo;Marca;Proveedor;Categoría;Costo;Moneda costo;Venta;Moneda venta;Stock\r\n'
    const url = URL.createObjectURL(new Blob(['\uFEFF', header], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'productos-plantilla.csv'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div class='flex flex-col gap-4 min-w-0'>
      <div class='flex flex-wrap gap-3 items-center justify-between rounded-xl border border-base-content/15 bg-base-100 p-4'>
        <div><h2 class='font-semibold'>Carga de productos</h2><p class='text-sm text-base-content/55'>Escribe, pega desde una planilla o importa un archivo.</p></div>
        <div class='flex gap-2 flex-wrap'>
          <Button fill='ghost' size='sm' onClick={downloadTemplate}><Icon class='size-4'><IconDownload /></Icon>Plantilla CSV</Button>
          <Button fill='outline' size='sm' disabled={importing} onClick={() => fileRef.current?.click()}>{importing ? 'Importando…' : 'Importar Excel / CSV'}</Button>
          <input ref={fileRef} class='hidden' type='file' accept='.xlsx,.csv,.tsv' onChange={importFile} />
        </div>
      </div>
      { importError && <div class='alert alert-error alert-soft text-sm'>{importError}</div> }
      <section class={`rounded-xl border border-base-content/15 bg-base-100 min-w-0 overflow-hidden ${importing ? 'pointer-events-none opacity-60' : ''}`}>
        <div class='flex flex-wrap gap-2 items-center p-3 border-b border-base-content/15'>
          <Button color='primary' fill='soft' size='sm' onClick={addRow}><Icon class='size-4'><IconPlus /></Icon>Agregar fila</Button>
          <Button fill='ghost' size='sm' disabled={!selection.length} onClick={duplicateRows}>Duplicar</Button>
          <Button fill='ghost' size='sm' color='error' disabled={!selection.length} onClick={() => removeRows(selection)}><Icon class='size-4'><IconTrash /></Icon>Eliminar</Button>
          <span class='ml-auto text-xs text-base-content/50'>{selection.length} seleccionadas</span>
        </div>
        <div class='overflow-auto max-h-[60vh] min-h-40'>
          <table ref={tableRef} class='table table-sm w-full border-separate border-spacing-0'>
            <thead class='sticky top-0 z-10 bg-base-200 text-base-content/70'>
              <tr>
                <th class='sticky left-0 z-12 bg-base-200 w-10 p-2'><input type='checkbox' class='checkbox checkbox-xs' aria-label='Seleccionar todas las filas' checked={selection.length === drafts.length} onChange={(event) => setSelected(event.currentTarget.checked ? drafts.map((draft) => draft.id) : [])} /></th>
                <th class='w-10 p-2'>#</th>
                { BATCH_FIELDS.map(({ key, label, width }) => <th key={key} class={`${width} border-l border-base-content/10 px-3 py-2`}>{label}{['title', 'costPrice', 'salePrice'].includes(key) && <span class='text-error'> *</span>}</th>) }
                <th class='min-w-28'>Secundarios</th><th class='min-w-32'>Imágenes</th><th class='w-10' />
              </tr>
            </thead>
            <tbody>
              { drafts.map((draft, row) => {
                const issues = showErrors ? errors.get(draft.id) ?? {} : {}
                return (
                  <tr key={draft.id} class='group'>
                    <td class='sticky left-0 z-2 bg-base-100 p-2 border-b border-base-content/10'><input type='checkbox' class='checkbox checkbox-xs' aria-label={`Seleccionar fila ${row + 1}`} checked={selection.includes(draft.id)} onChange={(event) => {
                      const checked = event.currentTarget.checked
                      setSelected((previous) => checked ? [...previous, draft.id] : previous.filter((id) => id !== draft.id))
                    }} /></td>
                    <td class='p-2 text-xs text-base-content/50 border-b border-base-content/10'>{row + 1}</td>
                    { BATCH_FIELDS.map(({ key, label, width }, column) => {
                      const className = `w-full min-w-0 h-8 px-2 rounded outline-none bg-transparent border focus:border-primary focus:bg-base-200 ${issues[key] ? 'border-error' : 'border-transparent'}`
                      return (
                        <td key={key} class={`${width} p-1 border-l border-b border-base-content/10`} title={issues[key]}>
                          { key.endsWith('Currency') ? (
                            <select data-cell={`${row}:${column}`} class={className} aria-label={`${label} fila ${row + 1}`} value={draft[key]} onChange={(event) => updateDraft(draft.id, { [key]: event.currentTarget.value })} onKeyDown={(event) => navigate(event, row, column)}>
                              { !CURRENCIES.some((currency) => currency === draft[key]) && <option value={draft[key]}>{draft[key] || 'Inválida'}</option> }
                              { CURRENCIES.map((currency) => <option key={currency}>{currency}</option>) }
                            </select>
                          ) : (
                            <input data-cell={`${row}:${column}`} aria-label={`${label} fila ${row + 1}`} aria-invalid={!!issues[key]} class={className} value={draft[key]} placeholder={key === 'title' ? 'Nuevo producto' : ['costPrice', 'salePrice'].includes(key) ? '0,00' : ''} onInput={(event) => updateDraft(draft.id, { [key]: event.currentTarget.value })} onKeyDown={(event) => navigate(event, row, column)} onPaste={(event) => paste(event, row, column)} />
                          ) }
                        </td>
                      )
                    }) }
                    <td class='p-1 border-b border-base-content/10'><Button size='xs' fill='ghost' color={issues.codes ? 'error' : undefined} title={issues.codes ?? 'Editar códigos'} onClick={() => onEdit(draft.id, 'codes')}><Icon class='size-4'><IconScan /></Icon>{draft.codes.length || 'Agregar'}</Button></td>
                    <td class='p-1 border-b border-base-content/10'>
                      <Button
                        size='xs'
                        fill='ghost'
                        color={issues.images ? 'error' : undefined}
                        title={issues.images ?? 'Editar imágenes'}
                        onClick={() => onEdit(draft.id, 'images')}
                      >
                        { draft.images[0] && (
                          <ImagePreview
                            image={draft.images[0]}
                            class='size-6 object-contain rounded bg-base-200'
                          />
                        ) }
                        { draft.images.length ? `${draft.images.length} imágenes` : '+ Agregar' }
                      </Button>
                    </td>
                    <td class='p-1 border-b border-base-content/10'><Button size='xs' fill='ghost' color='error' shape='square' title='Eliminar fila' onClick={() => removeRows([draft.id])}><Icon class='size-4'><IconTrash /></Icon></Button></td>
                  </tr>
                )
              }) }
            </tbody>
          </table>
        </div>
        <div class='flex flex-wrap items-center justify-between gap-3 p-3 border-t border-base-content/15'>
          <Button fill='ghost' size='sm' onClick={addRow}><Icon class='size-4'><IconPlus /></Icon>Nueva fila</Button>
          <div class='flex flex-wrap items-center gap-3 text-xs text-base-content/60'>
            <span>{active.length} productos</span><span class='flex items-center gap-1 text-success'><Icon class='size-4'><IconCheck /></Icon>{valid} listos</span>
            <span class='flex items-center gap-1 text-error'><Icon class='size-4'><IconAlert /></Icon>{active.length - valid} con errores</span>
          </div>
        </div>
      </section>
      <div class='flex flex-wrap gap-2 items-center text-xs text-base-content/50'><kbd class='kbd kbd-xs'>Tab</kbd> Siguiente celda <kbd class='kbd kbd-xs'>Enter</kbd> Siguiente fila <kbd class='kbd kbd-xs'>Ctrl + V</kbd> Pegar celdas</div>
    </div>
  )
}
