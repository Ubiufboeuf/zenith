import { expect, test } from 'bun:test'
import { classifyQuery } from '../../src/lib/thunder/query'
import type { SaleCommand } from '../../src/lib/thunder/commands'
import { compilePriceExpression } from '../../src/lib/thunder/priceExpression'

const price = (expression: string): SaleCommand => ({ kind: 'price-formula', expression })
const quantity = (expression: string): SaleCommand => ({ kind: 'line-formula', field: 'quantity', expression })
const discount = (expression: string): SaleCommand => ({ kind: 'line-formula', field: 'discount', expression })

const cases: [string, SaleCommand][] = [
  ['elevar los precios un 20%', price('venta * (1 + 20 / 100)')],
  ['encarecé los precios en un 5%', price('venta * (1 + 5 / 100)')],
  ['rebajame los precios un 2,5%', price('venta * (1 - 2.5 / 100)')],
  ['abaratar los precios un 10%', price('venta * (1 - 10 / 100)')],
  ['subir un 15% los precios', price('venta * (1 + 15 / 100)')],
  ['bajar un 2,5% a todos los precios', price('venta * (1 - 2.5 / 100)')],
  ['fijar precios según coste * 1.3', price('compra * 1.3')],
  ['asignar precios: compra * 2', price('compra * 2')],
  ['definir precio de venta a costo * 2', price('compra * 2')],
  ['volver a los precios iniciales', price('original')],
  ['revierte los precios', price('original')],
  ['reponer los precios originales', price('original')],
  ['doblame las cantidades', quantity('cantidad * 2')],
  ['cuadruplicar las unidades', quantity('cantidad * 4')],
  ['reducí las cantidades a la mitad', quantity('cantidad / 2')],
  ['dividir las cantidades entre 2,5', quantity('cantidad / 2.5')],
  ['multiplica todas las cantidades por 1,5', quantity('cantidad * 1.5')],
  ['sumá 2 unidades a cada artículo', quantity('cantidad + 2')],
  ['restar 1 unidad de cada línea', quantity('cantidad - 1')],
  ['aumenta las cantidades en un 10%', quantity('cantidad * (1 + 10 / 100)')],
  ['disminuye las unidades un 25%', quantity('cantidad * (1 - 25 / 100)')],
  ['fijar todas las cantidades a 1', quantity('1')],
  ['podés poner las unidades a 2,5 por favor', quantity('2.5')],
  ['borrar los descuentos individuales', discount('0')],
  ['retirar el descuento por artículo', discount('0')],
  ['dejá todos los artículos sin descuentos', discount('0')],
  ['dar una rebaja del 10% a cada artículo', discount('10')],
  ['aplicar una bonificación del 5% a todas las líneas', discount('5')],
  ['aplicar un descuento del 15% a todos los productos', discount('15')]
]

for (const [phrase, expected] of cases) {
  test(phrase, () => {
    expect(classifyQuery(phrase)).toEqual(expected)
    if (expected.kind === 'price-formula') expect(compilePriceExpression(expected.expression)).not.toBe('')
  })
}

for (const input of [
  'no doblar las cantidades', '¿fijar precios según compra * 2?', 'buscar: rebajar precios un 5%',
  'si subir un 15% los precios', 'duplicar cantidades de Ryzen', 'restar 2 unidades de Samsung',
  'dar una rebaja del 10% a la venta', 'aplicar una bonificación del 5% a clientes',
  'quitar descuentos generales', 'dejar productos sin descuentos', 'reducir cantidades'
]) {
  test('no interpreta: ' + input, () => expect(classifyQuery(input).kind).toBe('search'))
}
