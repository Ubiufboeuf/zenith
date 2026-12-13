import { describe, expect, test } from 'bun:test'
import { classifyQuery } from '../../src/lib/thunder/query'
import { searchThunder } from '../../src/lib/thunder/search'
import { addSaleProduct, canAddSaleProduct, registerSaleProductAction } from '../../src/lib/thunder/saleContext'
import type { NavigationResult, ThunderDependencies, ThunderSection } from '../../src/lib/thunder/types'

const dashboard: NavigationResult = {
  kind: 'navigation', id: 'navigation:dashboard', title: 'Dashboard', description: 'Inicio', href: '/'
}

function setup (overrides: Partial<ThunderDependencies> = {}) {
  const calls = { calculation: 0, navigation: 0, products: 0 }
  const sections: ThunderSection[] = []
  const controller = new AbortController()
  const dependencies: ThunderDependencies = {
    calculate: (expression, variables) => {
      calls.calculation++
      if (expression === '2+2') return '4'
      if (expression === 'compra * 1.22 * 1.3' && variables) return String(variables.compra * 1.22 * 1.3)
      throw new Error('Expresión inválida')
    },
    searchNavigation: async () => {
      calls.navigation++
      return [dashboard]
    },
    searchProducts: async () => {
      calls.products++
      return []
    },
    remoteDelay: 0,
    ...overrides
  }

  function run (query: string) {
    return searchThunder(query, dependencies, controller.signal, (section) => sections.push(section))
  }

  return { calls, sections, controller, run }
}

describe('Thunder: selección de intención', () => {
  test('detecta cálculos sin enviar búsquedas', () => {
    expect(classifyQuery('2+2')).toEqual({ kind: 'calculation', expression: '2+2' })
    expect(classifyQuery('sqrt(16)').kind).toBe('calculation')
    expect(classifyQuery('=123').kind).toBe('calculation')
  })

  test('un código numérico y un título de producto siguen siendo búsquedas', () => {
    expect(classifyQuery('123456789').kind).toBe('search')
    expect(classifyQuery('Ryzen 5 5600').kind).toBe('search')
    expect(classifyQuery('buscar: 123-456')).toEqual({ kind: 'search', text: '123-456' })
  })

  test('detecta las dos sintaxis de fórmula', () => {
    expect(classifyQuery('actualizar todos los precios en base a: compra * 1.22 * 1.3')).toEqual({ kind: 'price-formula', expression: 'compra * 1.22 * 1.3' })
    expect(classifyQuery('precio de venta = compra * 1.3').kind).toBe('price-formula')
  })
})

describe('Thunder: coordinación de fuentes', () => {
  test('publica el cálculo antes de esperar una promesa', async () => {
    const { run, sections, calls } = setup()
    const pending = run('2+2')
    expect(sections).toEqual([{ source: 'calculation', status: 'ready', results: [{ kind: 'calculation', id: 'calculation', expression: '2+2', value: '4' }] }])
    await pending
    expect(calls).toEqual({ calculation: 1, navigation: 0, products: 0 })
  })

  test('las fórmulas se preparan sin catálogo ni evaluación ficticia', async () => {
    const { run, sections, calls } = setup()
    await run('actualizar todos los precios en base a: compra * 1.22 * 1.3')
    const result = sections[0].results[0]
    expect(result.kind).toBe('price-formula')
    if (result.kind !== 'price-formula') throw new Error('Resultado incorrecto')
    expect(result.expression).toBe('compra * 1.22 * 1.3')
    expect(calls).toEqual({ calculation: 0, navigation: 0, products: 0 })
  })

  test('una expresión incompleta no activa una búsqueda remota', async () => {
    const { run, sections, calls } = setup()
    await run('2+')
    expect(sections[0].status).toBe('error')
    expect(calls.products).toBe(0)
  })

  test('rechaza cálculos no finitos y difiere las fórmulas a las líneas reales', async () => {
    const invalid = setup({ calculate: () => 'Infinity' })
    await invalid.run('2/0')
    expect(invalid.sections[0].status).toBe('error')
    const negative = setup({ calculate: () => '-1' })
    await negative.run('precio de venta = compra - 2000')
    expect(negative.sections[0].status).toBe('ready')
  })

  test('la consulta vacía ofrece navegación sin red', async () => {
    const { run, calls } = setup()
    await run('')
    expect(calls).toEqual({ calculation: 0, navigation: 1, products: 0 })
  })

  test('navegación se publica antes de que responda el catálogo', async () => {
    let release: () => void = () => {}
    const blocked = new Promise<[]>(resolve => { release = () => resolve([]) })
    const { run, sections } = setup({ searchProducts: () => blocked })
    const pending = run('productos')
    await Promise.resolve()
    expect(sections.some(section => section.source === 'navigation' && section.status === 'ready')).toBe(true)
    expect(sections.some(section => section.source === 'products' && section.status === 'ready')).toBe(false)
    release()
    await pending
    expect(sections.some(section => section.source === 'products' && section.status === 'ready')).toBe(true)
  })

  test('cancelar durante la espera evita iniciar la petición', async () => {
    const { run, controller, calls } = setup({ remoteDelay: 100 })
    const pending = run('producto')
    controller.abort()
    await pending
    expect(calls.products).toBe(0)
  })

  test('una respuesta obsoleta no se publica aunque ignore la cancelación', async () => {
    let release: (results: NavigationResult[]) => void = () => {}
    const response = new Promise<NavigationResult[]>(resolve => { release = resolve })
    const { run, controller, sections } = setup({ searchNavigation: () => response })
    const pending = run('dashboard')
    controller.abort()
    release([dashboard])
    await pending
    expect(sections.some(section => section.status === 'ready')).toBe(false)
  })

  test('un fallo de catálogo no elimina resultados de navegación', async () => {
    const { run, sections } = setup({ searchProducts: async () => { throw new Error('Sin red') } })
    await run('productos')
    expect(sections.some(section => section.source === 'navigation' && section.status === 'ready')).toBe(true)
    expect(sections.some(section => section.source === 'products' && section.status === 'error')).toBe(true)
  })
})

describe('Thunder: contexto de venta', () => {
  test('la acción solo existe mientras el espacio editable está registrado', () => {
    expect(canAddSaleProduct()).toBe(false)
    let added = ''
    const unregister = registerSaleProductAction((id) => { added = id; return true })
    try {
      expect(canAddSaleProduct()).toBe(true)
      expect(addSaleProduct('product-1')).toBe(true)
      expect(added).toBe('product-1')
    } finally {
      unregister()
    }
    expect(addSaleProduct('product-2')).toBe(false)
  })

  test('desregistrar una acción anterior no desactiva una nueva', () => {
    const first = registerSaleProductAction(() => false)
    const second = registerSaleProductAction(() => true)
    first()
    try {
      expect(addSaleProduct('product-1')).toBe(true)
    } finally {
      second()
    }
  })
})
