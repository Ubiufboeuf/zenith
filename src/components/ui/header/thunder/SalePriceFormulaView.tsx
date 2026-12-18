import { calc } from '@mangufaf/zalk'
import { useMemo, useState } from 'preact/hooks'
import { Button } from '@/components/ui/Button'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { convertToCurrency } from '@/lib/currencies'
import { applySalePrices, previewSalePrices } from '@/lib/sales/priceFormula'
import { applyLineFormula, previewLineFormula } from '@/lib/sales/lineFormula'
import { normalizeSaleExpression } from '@/lib/thunder/commands'
import type { SaleCommand } from '@/lib/thunder/commands'
import { canAddSaleProduct } from '@/lib/thunder/saleContext'
import { formatCurrency } from '@/utils/currencies'

interface Props {
  command: SaleCommand
  onBack: () => void
  onApplied: () => void
}

export function SalePriceFormulaView ({ command, onBack, onApplied }: Props) {
  const lines = useNewSaleStore(state => state.listedItems)
  const checkoutOpen = useNewSaleStore(state => state.isCheckoutModalOpen)
  const draftId = useNewSaleStore(state => state.draftId)
  const [initialDraftId] = useState(draftId)
  const [formula, setFormula] = useState(command.expression)
  const [selected, setSelected] = useState(() => new Set(lines.filter(line => line.enabled).map(line => line.id)))
  const [message, setMessage] = useState('')
  const isPrice = command.kind === 'price-formula'
  const field = command.kind === 'line-formula' ? command.field : undefined
  const isDiscount = field === 'discount'
  const title = isPrice ? 'Actualizar precios' : isDiscount ? 'Actualizar descuentos individuales' : 'Actualizar cantidades'
  const label = isPrice ? 'Precio unitario' : isDiscount ? 'Descuento (%)' : 'Cantidad'
  const variables = isPrice ? 'original = precio de catálogo · venta = precio actual · compra = costo · iva = factor de la línea. Ejemplo: original sin iva + iva * ganancia de 1.3' : 'cantidad = cantidad actual; descuento = porcentaje de descuento individual (0–100).'

  const plan = useMemo(() => {
    const expression = normalizeSaleExpression(formula)
    if (command.kind === 'price-formula') {
      const previews = previewSalePrices(lines, expression, (text, vars) => calc(text, vars), convertToCurrency)
      return {
        rows: previews.map(row => ({ id: row.id, previous: row.previousPrice, next: row.nextPrice, error: row.error })),
        apply: (selection: ReadonlySet<string>) => applySalePrices(lines, previews, selection)
      }
    }
    const previews = previewLineFormula(lines, command.field, expression, (text, vars) => calc(text, vars))
    return { rows: previews, apply: (selection: ReadonlySet<string>) => applyLineFormula(lines, command.field, previews, selection) }
  }, [lines, formula, command])

  const chosen = plan.rows.filter(row => selected.has(row.id))
  const changed = chosen.filter(row => row.next !== undefined && row.next !== row.previous)
  const invalid = chosen.some(row => row.error || row.next === undefined)
  const saleChanged = draftId !== initialDraftId
  const canApply = !checkoutOpen && !saleChanged && !invalid && changed.length > 0 && chosen.length === selected.size

  function select (ids: string[]) {
    setSelected(new Set(ids))
    setMessage('')
  }

  function toggle (id: string, checked: boolean) {
    setSelected(previous => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
    setMessage('')
  }

  function apply () {
    const state = useNewSaleStore.getState()
    if (!canApply || state.isCheckoutModalOpen || !canAddSaleProduct() || location.pathname.replace(/\/$/, '') !== '/sales/new') return
    if (state.listedItems !== lines || state.draftId !== initialDraftId) {
      setMessage('La venta cambió. Vuelve a abrir la operación y revisa los valores.')
      return
    }
    try {
      state.setListedItems(plan.apply(selected))
      onApplied()
    } catch {
      setMessage('No se aplicaron cambios. Revisa la selección y la fórmula.')
    }
  }

  return <div class='flex min-h-0 flex-1 flex-col'>
    <div class='flex flex-col gap-2 border-b border-base-content/15 px-4 py-3'>
      <Button size='xs' fill='ghost' class='self-start' onClick={onBack}>← Volver a Thunder</Button>
      <h2 class='text-lg font-semibold'>{title} de esta venta</h2>
      <label class='flex flex-col gap-1 text-sm'>
        {label} =
        <input class='input w-full font-mono' value={formula} maxLength={250} onInput={event => { setFormula(event.currentTarget.value); setMessage('') }} />
      </label>
      <p class='text-xs text-base-content/60'>{variables}</p>
      <div class='flex flex-wrap items-center gap-1'>
        <Button size='xs' fill='outline' onClick={() => select(lines.filter(line => line.enabled).map(line => line.id))}>Habilitados</Button>
        <Button size='xs' fill='outline' onClick={() => select(lines.map(line => line.id))}>Todos los cargados</Button>
        <Button size='xs' fill='ghost' onClick={() => select([])}>Ninguno</Button>
      </div>
    </div>
    <div class='min-h-0 flex-1 overflow-y-auto divide-y divide-base-content/10 px-4'>
      {!lines.length && <p class='py-6 text-sm text-base-content/60'>No hay artículos cargados en esta venta.</p>}
      {lines.map((line, index) => {
        const row = plan.rows[index]
        function format (value: number) {
          if (isPrice) return formatCurrency(value, line.product.saleCurrency)
          return `${value.toLocaleString('es-UY', { maximumFractionDigits: 8 })}${isDiscount ? ' %' : ''}`
        }
        return <label key={line.id} class='flex cursor-pointer items-center gap-3 py-3'>
          <input type='checkbox' class='checkbox checkbox-sm checkbox-accent' checked={selected.has(line.id)} onChange={event => toggle(line.id, event.currentTarget.checked)} />
          <div class='min-w-0 flex-1'>
            <strong class='block break-words text-sm'>{line.product.title}</strong>
            <span class='block text-xs text-base-content/60'>{isPrice && `Compra: ${formatCurrency(line.product.costPrice, line.product.costCurrency)} · Original: ${formatCurrency(line.product.salePrice, line.product.saleCurrency)} · IVA: ${line.ivaRate}% · `}Cantidad: {line.quantity}{!line.enabled && ' · Deshabilitado'}</span>
            <span class='text-sm tabular-nums'>{format(row.previous)} → {row.next === undefined ? '—' : format(row.next)}</span>
            {row.error && <span class='block text-xs text-error'>{row.error}</span>}
            {isPrice && row.next === 0 && <span class='block text-xs text-warning'>El precio quedará en cero</span>}
          </div>
        </label>
      })}
    </div>
    <footer class='flex flex-col gap-2 border-t border-base-content/15 px-4 py-3'>
      <p class='text-xs text-base-content/70'>{chosen.length} seleccionados · {changed.length} líneas cambiarán. Solo se modificará esta venta.</p>
      {message && <p role='alert' class='text-xs text-error'>{message}</p>}
      {saleChanged && <p class='text-xs text-error'>Cambió el borrador. Vuelve a abrir la operación.</p>}
      {invalid && <p class='text-xs text-error'>Corrige la fórmula o excluye las líneas inválidas.</p>}
      <div class='flex justify-end gap-2'>
        <Button size='sm' fill='ghost' onClick={onBack}>Cancelar</Button>
        <Button size='sm' color='accent' disabled={!canApply} onClick={apply}>Aplicar a la venta</Button>
      </div>
    </footer>
  </div>
}
