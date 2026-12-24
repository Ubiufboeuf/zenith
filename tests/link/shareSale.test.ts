import { afterEach, beforeEach, expect, test } from 'bun:test'
import { v4 } from 'uuid'
import { shareSale } from '@/lib/link/shareSale'
import { registerSaleProductAction } from '@/lib/thunder/saleContext'
import type { ZenithLink } from '@/models/link'
import type { LinkedPreview, LinkedSale } from '@/types/linkTypes'
import { useNewSaleStore } from '@/stores/newSaleStore'

const draftId = v4()
const id = v4()
const disabled = v4()
const guest = { id: v4(), name: 'Celular', role: 'guest', type: 'mobile', connected: true } as const
const version = { draftId, revision: 0 }
let handle: Parameters<ZenithLink['handleActions']>[0]
let stop: () => void
let unregister: () => void

beforeEach(() => {
  const productId = v4()
  const product = {
    id: productId, title: 'Café', subtitle: '', provider: '', category: '', brand: '',
    costPrice: 5000, salePrice: 10000, costCurrency: 'UYU', saleCurrency: 'UYU',
    codes: [{ id: v4(), productId, code: '0123', type: 'MAIN', isMain: true }], stock: 1
  } as const
  const line = {
    id, productId, product: { ...product, codes: [...product.codes] }, unitPriceAtMoment: 10000,
    ivaRate: 22, discount: 0, discountType: '%' as const, quantity: 1, enabled: true
  }
  useNewSaleStore.setState({
    ...useNewSaleStore.getInitialState(), draftId, products: [line.product],
    listedItems: [line, { ...line, id: disabled, enabled: false }]
  }, true)
  unregister = registerSaleProductAction(() => {
    useNewSaleStore.getState().updateListedItem(id, { quantity: 2 })
    return true
  })
  stop = shareSale({
    getDevices: () => [guest],
    publishSale: () => {},
    handleActions: handler => {
      handle = handler
      return () => {}
    }
  }, draftId, guest.id, () => {})
})

afterEach(() => {
  stop()
  unregister()
  useNewSaleStore.setState(useNewSaleStore.getInitialState(), true)
})

function query (query: string) {
  const preview = handle({ event: 'thunder:query', data: { ...version, query } }) as LinkedPreview
  return (ids = [id]) => handle({ event: 'thunder:apply', data: { ...version, planId: preview.planId, ids } })
}

test('Los importes se calculan en la venta y el plan se consume una sola vez', () => {
  const apply = query('venta = compra * 1.22 * 1.3')
  expect(useNewSaleStore.getState().listedItems[0].unitPriceAtMoment).toBe(10000)
  apply()
  const lines = useNewSaleStore.getState().listedItems
  expect(lines.map(line => line.unitPriceAtMoment)).toEqual([7930, 10000])
  expect(lines[0].product.salePrice).toBe(10000)
  expect(() => apply()).toThrow()
  const sale = handle({ event: 'sale:read', data: null }) as LinkedSale
  expect(sale.revision).toBe(1)
  expect(sale.total).toBe(7930)
  expect(sale.items[0]).not.toHaveProperty('product')
  expect(sale).not.toHaveProperty('payments')
})

test('Se rechazan IDs repetidos, deshabilitados o inexistentes sin modificar líneas', () => {
  const apply = query('duplicar cantidades')
  for (const ids of [[id, id], [disabled, id], [v4(), id], []]) expect(() => apply(ids)).toThrow()
  expect(useNewSaleStore.getState().listedItems[0].quantity).toBe(1)
})

test('Cambiar de borrador, editar o cobrar invalida las acciones anteriores', () => {
  const apply = query('descuento por artículo del 10%')
  const state = useNewSaleStore.getState()
  state.updateListedItem(id, { quantity: 3 })
  expect(() => apply()).toThrow()
  state.openCheckoutModal()
  expect(() => query('duplicar cantidades')).toThrow(/pausada/)
  state.closeCheckoutModal()
  state.setDraftId(v4())
  expect(() => apply()).toThrow()
  expect(useNewSaleStore.getState().listedItems[0].discount).toBe(0)
})

test('El escaneo exige el código completo y descarta la repetición de la misma solicitud', () => {
  const scan = (code: string) => handle({ event: 'product:scan', data: { ...version, code } })
  expect(() => scan('123')).toThrow()
  scan('0123')
  expect(() => scan('0123')).toThrow()
  expect(useNewSaleStore.getState().listedItems[0].quantity).toBe(2)
})

test('Comandos ajenos a la venta, fórmulas inválidas y descuentos fuera de rango no se aplican', () => {
  expect(() => query('cerrar venta')).toThrow()
  expect(() => query('venta = invalida')()).toThrow()
  expect(() => query('descuento = 125')()).toThrow()
  expect(() => query('cantidad = 0')()).toThrow()
})

test('Deshacer solo revierte la última lectura válida y no pisa ediciones locales', () => {
  handle({ event: 'product:scan', data: { ...version, code: '0123' } })
  const undo = (revision: number) => handle({ event: 'product:undo', data: { draftId, revision } })
  undo(1)
  expect(useNewSaleStore.getState().listedItems[0].quantity).toBe(1)
  expect(() => undo(2)).toThrow()
  handle({ event: 'product:scan', data: { draftId, revision: 2, code: '0123' } })
  useNewSaleStore.getState().updateListedItem(id, { quantity: 9 })
  expect(() => undo(4)).toThrow()
  expect(useNewSaleStore.getState().listedItems[0].quantity).toBe(9)
})

test('Un código compartido requiere elegir un ID válido antes de sumar una unidad', () => {
  const first = useNewSaleStore.getState().products[0]
  const other = { ...first, id: v4(), subtitle: 'Otra presentación', codes: [...first.codes, ...first.codes] }
  useNewSaleStore.setState({ products: [first, other] })
  const scan = (productId?: string) => handle({ event: 'product:scan', data: { ...version, code: '0123', productId } })
  const result = scan() as { matches: { id: string }[] }
  expect(result.matches.map(item => item.id)).toEqual([first.id, other.id])
  expect(result.matches[0]).not.toHaveProperty('costPrice')
  expect(() => scan(v4())).toThrow()
  expect(useNewSaleStore.getState().listedItems[0].quantity).toBe(1)
  unregister()
  let added = ''
  unregister = registerSaleProductAction(productId => { added = productId; return true })
  scan(other.id)
  expect(added).toBe(other.id)
})

test('Dos huéspedes ven los cambios y solo el autor puede deshacer su lectura', () => {
  const other = { ...guest, id: v4() }
  let second!: typeof handle
  const targets: string[] = []
  const unshare = shareSale({
    getDevices: () => [guest, other],
    publishSale: (_, target) => { targets.push(target) },
    handleActions: (handler, target) => {
      expect(target).toBe(other.id)
      second = handler
      return () => {}
    }
  }, draftId, other.id, () => {})
  try {
    second({ event: 'product:scan', data: { ...version, code: '0123' } })
    const read = { event: 'sale:read', data: null } as const
    const firstView = handle(read) as LinkedSale
    const secondView = second(read) as LinkedSale
    expect(firstView.items).toEqual(secondView.items)
    expect(firstView.undo).toBe(false)
    expect(secondView.undo).toBe(true)
    expect(() => handle({ event: 'product:undo', data: { draftId, revision: firstView.revision } })).toThrow()
  } finally {
    unshare()
  }
  expect(targets).toEqual([other.id, other.id])
  expect(() => handle({ event: 'sale:read', data: null })).not.toThrow()
})
