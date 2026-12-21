import { expect, test } from 'bun:test'
import { readToken } from '@/lib/link/invitation'
import { acceptContinuousRead } from '@/lib/scanner/reading'
import { centeredSquare } from '@/lib/scanner/frame'
import { parsePrice, parseRange } from '@/lib/filters/parseProductFilters'
import { getInitialPrice } from '@/lib/filters/productFilterDraft'
import { readSalesFilters, readProductFilters } from '@/lib/filters/readListFilters'

test('El QR de Link conserva el token y rechaza rutas o formatos ajenos', () => {
  const token = 'a'.repeat(48)
  expect(readToken('https://zenith.test/link/#join=' + token)).toBe(token)
  expect(readToken('https://zenith.test/products#join=' + token)).toBeUndefined()
  expect(readToken('https://zenith.test/link#join=123456')).toBeUndefined()
  expect(readToken('6922621506027')).toBeUndefined()
})

test('El escáner no vuelve a leer el mismo código mientras permanece visible', () => {
  const last = { value: '', time: 0 }
  expect(acceptContinuousRead(last, '00123', 0)).toBe(true)
  expect(acceptContinuousRead(last, '00123', 1200)).toBe(false)
  expect(acceptContinuousRead(last, '00123', 2400)).toBe(false)
  expect(acceptContinuousRead(last, '00123', 4000)).toBe(true)
  expect(acceptContinuousRead(last, '00456', 4001)).toBe(true)
})

test('Una lectura bloqueada conserva el último código y no agrega otro', () => {
  const last = { value: '00123', time: 100 }
  expect(acceptContinuousRead(last, '00123', 500, true)).toBe(false)
  expect(last.time).toBe(500)
  expect(acceptContinuousRead(last, '999', 600, true)).toBe(false)
  expect(last.value).toBe('00123')
  expect(acceptContinuousRead(last, '999', 601)).toBe(true)
})

test('El recorte cuadrado se centra en ambos ejes y respeta el límite', () => {
  expect(centeredSquare(1280, 720, 640)).toEqual({ x: 280, y: 0, side: 720, size: 640 })
  expect(centeredSquare(720, 1280, 960)).toEqual({ x: 0, y: 280, side: 720, size: 720 })
})

test('Los filtros controlados mantienen escala monetaria, moneda y stock fraccionario', () => {
  expect(parsePrice({ ...getInitialPrice(), min: '12.34', currency: 'USD' })).toEqual({ min: 1234, max: undefined, currency: 'USD' })
  expect(parseRange({ min: '-2.5', max: '0' })).toEqual({ min: -2.5, max: 0 })
  expect(() => parseRange({ min: '10', max: '2' })).toThrow()
  expect(() => parseRange({ min: '-1', max: '' }, true)).toThrow()
})

test('Los filtros de formularios mantienen selección vacía, moneda y conversión', () => {
  const data = new FormData()
  data.set('total-min', '2.50')
  data.set('total-currency', 'EUR')
  data.append('currencies', 'UYU')
  const result = readSalesFilters(data)
  expect(result.total).toEqual({ min: 250, max: undefined, currency: 'EUR' })
  expect(result.currencies).toEqual(['UYU'])
  expect(result.paymentMethods).toEqual([])
  data.set('stock-min', '-1.25')
  expect(readProductFilters(data).stock).toEqual({ min: -1.25, max: undefined })
})

test('La fecha Hasta incluye el día elegido y rechaza un rango invertido', () => {
  const data = new FormData()
  data.set('since', '2026-12-20')
  data.set('until', '2026-12-20')
  const result = readSalesFilters(data)
  const expected = new Date('2026-12-20T00:00:00')
  expected.setDate(expected.getDate() + 1)
  expect(result.until).toBe(expected.toISOString())
  data.set('since', '2026-12-22')
  expect(() => readSalesFilters(data)).toThrow()
})
