import { scanMatches } from '@/lib/sales/scanMatches'
import { v4 } from 'uuid'
import { useNewSaleStore } from '@/stores/newSaleStore'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { calculateSaleSummary } from '@/lib/sales/newSaleUtils'
import { classifyQuery } from '@/lib/thunder/query'
import { addSaleProduct, canAddSaleProduct } from '@/lib/thunder/saleContext'
import { planSaleCommand } from '@/lib/thunder/salePlan'
import type { LinkedSale, LinkRequest } from '@/types/linkTypes'
import type { ZenithLink } from '@/models/link'

const stale = 'La venta cambió. Revisá los artículos y repetí la vista previa.'

export function shareSale (link: Pick<ZenithLink, 'getDevices' | 'publishSale' | 'handleActions'>, draftId: string, guestId: string, notify: (message: string) => void, initialRevision = 0) {
  let revision = initialRevision
  let undo: ReturnType<typeof useNewSaleStore.getState>['listedItems'] | undefined
  let plan: { id: string, command: ReturnType<typeof planSaleCommand> } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function current () {
    const state = useNewSaleStore.getState()
    if (state.draftId !== draftId || !link.getDevices().some(device => device.id === guestId && device.connected)) throw new Error('La venta ya no está compartida.')
    if (state.listedItems.length > 300) throw new Error('Link admite hasta 300 artículos por venta.')
    return state
  }

  function snapshot (): LinkedSale {
    const state = current()
    const currency = state.currency ?? DEFAULT_CURRENCY
    const { total } = calculateSaleSummary(state.listedItems, state.generalDiscount ?? 0, state.generalDiscountType, currency)
    return {
      draftId, revision, currency, total, undo: !!undo, paused: state.isCheckoutModalOpen,
      items: state.listedItems.map(line => ({
        id: line.id, title: line.product.title.slice(0, 512), quantity: line.quantity,
        price: line.unitPriceAtMoment, currency: line.product.saleCurrency,
        discount: line.discount, enabled: line.enabled
      }))
    }
  }

  function handle (request: LinkRequest) {
    if (request.event === 'sale:read') return snapshot()
    if (request.event === 'catalog:scan') throw new Error('Abrí Productos para buscar por código.')
    if (request.event === 'product:code') throw new Error('No hay un formulario de producto abierto.')
    const state = current()
    if (state.isCheckoutModalOpen || !canAddSaleProduct()) throw new Error('La venta está pausada.')
    if (request.data.draftId !== draftId || request.data.revision !== revision) throw new Error(stale)
    const lines = state.listedItems

    if (request.event === 'product:undo') {
      if (!undo) throw new Error('Ya no se puede deshacer esa lectura.')
      state.setListedItems(undo)
      notify('Última lectura deshecha')
      return 'Última lectura deshecha'
    }

    if (request.event === 'product:scan') {
      const code = request.data.code.trim()
      if (!state.products.length) throw new Error('El catálogo todavía no está disponible.')
      const matches = scanMatches(state.products, code)
      if (!matches.length) throw new Error('Código desconocido. Revisá el producto.')
      const { productId } = request.data
      if (!productId && matches.length > 1) return { matches }
      const product = productId ? matches.find(item => item.id === productId) : matches[0]
      if (!product) throw new Error('El artículo elegido ya no corresponde al código.')
      const existing = lines.find(line => line.productId === product.id)
      if (existing && !existing.enabled) throw new Error('Ese artículo está deshabilitado en la venta.')
      if (!existing && lines.length >= 300) throw new Error('Link admite hasta 300 artículos.')
      if (!addSaleProduct(product.id)) throw new Error('No se pudo agregar el artículo.')
      undo = lines
      const message = product.title.slice(0, 120) + ' · ' + ((existing?.quantity ?? 0) + 1) + ' en la venta'
      notify(message)
      return message
    }

    if (request.event === 'thunder:query') {
      plan = undefined
      if (!lines.length) throw new Error('Primero agregá un artículo.')
      const command = classifyQuery(request.data.query)
      if (command.kind === 'command-error') throw new Error(command.message)
      if (command.kind !== 'price-formula' && command.kind !== 'line-formula') {
        throw new Error('Usá un comando de precio, cantidad o descuento por artículo.')
      }
      if (!command.expression.trim()) throw new Error('Completá la fórmula.')
      const result = planSaleCommand(lines, command)
      plan = { id: v4(), command: result }
      return { draftId, revision, planId: plan.id, field: result.field, rows: result.rows }
    }

    if (request.event !== 'thunder:apply' || !plan || plan.id !== request.data.planId) throw new Error(stale)
    const selected = new Set(request.data.ids)
    if (!selected.size || selected.size !== request.data.ids.length ||
        lines.filter(line => line.enabled && selected.has(line.id)).length !== selected.size) {
      throw new Error('La selección contiene artículos inválidos o deshabilitados.')
    }
    // El huésped solo devuelve identificadores. Los importes salen del plan local.
    const next = plan.command.apply(selected)
    const changed = next.filter((line, i) => line !== lines[i])
    if (!changed.length) throw new Error('La selección no tiene cambios.')
    if (changed.some(line => line.unitPriceAtMoment * line.quantity > Number.MAX_SAFE_INTEGER)) {
      throw new Error('El importe supera el límite admitido.')
    }
    const label = { price: 'Precios', discount: 'Descuentos', quantity: 'Cantidades' }[plan.command.field]
    plan = undefined
    state.setListedItems(next)
    const message = label + ' · ' + changed.length + (changed.length === 1 ? ' artículo actualizado' : ' artículos actualizados')
    notify(message)
    return message
  }

  function publish () {
    clearTimeout(timer)
    try {
      link.publishSale(snapshot(), guestId)
    } catch {
      link.publishSale(null, guestId)
    }
  }

  const stop = link.handleActions(handle, guestId)
  const unsubscribe = useNewSaleStore.subscribe((state, previous) => {
    if (state.draftId === previous.draftId && state.listedItems === previous.listedItems &&
        state.currency === previous.currency && state.generalDiscount === previous.generalDiscount &&
        state.generalDiscountType === previous.generalDiscountType && state.isCheckoutModalOpen === previous.isCheckoutModalOpen) return
    undo = undefined
    revision++
    plan = undefined
    clearTimeout(timer)
    timer = setTimeout(publish, 50)
  })
  publish()

  return () => {
    clearTimeout(timer)
    stop()
    unsubscribe()
    if (link.getDevices().some(device => device.id === guestId)) link.publishSale(null, guestId)
  }
}
