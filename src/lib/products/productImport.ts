import { createProductDraft, type DraftField, type ProductDraft } from './productDraft'

export const BATCH_FIELDS: { key: DraftField; label: string; width: string }[] = [
  { key: 'title', label: 'Título', width: 'min-w-56' },
  { key: 'mainCode', label: 'Código principal', width: 'min-w-32' },
  { key: 'subtitle', label: 'Subtítulo', width: 'min-w-44' },
  { key: 'brand', label: 'Marca', width: 'min-w-32' },
  { key: 'provider', label: 'Proveedor', width: 'min-w-32' },
  { key: 'category', label: 'Categoría', width: 'min-w-32' },
  { key: 'costPrice', label: 'Costo', width: 'min-w-28' },
  { key: 'costCurrency', label: 'Moneda', width: 'min-w-22' },
  { key: 'salePrice', label: 'Venta', width: 'min-w-28' },
  { key: 'saleCurrency', label: 'Moneda', width: 'min-w-22' },
  { key: 'stock', label: 'Stock', width: 'min-w-24' }
]

const headerAliases: Record<string, DraftField> = {
  titulo: 'title', nombre: 'title', producto: 'title', title: 'title',
  subtitulo: 'subtitle', subtitle: 'subtitle', marca: 'brand', brand: 'brand',
  proveedor: 'provider', provider: 'provider', categoria: 'category', category: 'category',
  costo: 'costPrice', preciocosto: 'costPrice', preciodecosto: 'costPrice', costprice: 'costPrice',
  monedacosto: 'costCurrency', costcurrency: 'costCurrency',
  venta: 'salePrice', precioventa: 'salePrice', preciodeventa: 'salePrice', saleprice: 'salePrice',
  monedaventa: 'saleCurrency', salecurrency: 'saleCurrency', stock: 'stock', stockinicial: 'stock',
  codigo: 'mainCode', code: 'mainCode', codigoprincipal: 'mainCode', maincode: 'mainCode'
}

function normalizeHeader (header: string): string {
  return header.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
}

export function parseDelimited (text: string, separator?: string): string[][] {
  const source = text.replace(/^\uFEFF/, '')
  const firstLine = source.split(/\r?\n/, 1)[0]
  const delimiter = separator ?? (firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (char === '"') {
      if (quoted && source[index + 1] === '"') {
        cell += '"'
        index++
      } else quoted = !quoted
    } else if (!quoted && char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && source[index + 1] === '\n') index++
      rows.push([...row, cell])
      row = []
      cell = ''
    } else cell += char
  }
  if (quoted) throw new Error('La planilla contiene comillas sin cerrar')
  if (row.length || cell) rows.push([...row, cell])
  return rows
}

export function draftsFromRows (rows: string[][]): ProductDraft[] {
  const nonEmpty = rows.filter((row) => row.some((cell) => cell.trim()))
  if (!nonEmpty.length) throw new Error('La planilla está vacía')
  const headers = nonEmpty[0].map((header) => headerAliases[normalizeHeader(header)])
  if (!headers.includes('title')) throw new Error('Incluye una columna Título o Nombre en la primera fila')

  return nonEmpty.slice(1).map((row) => {
    const draft = createProductDraft()
    headers.forEach((key, index) => {
      const value = row[index]?.trim() ?? ''
      if (!key || !value) return
      draft[key] = key.endsWith('Currency') ? value.toUpperCase() : value
    })
    return draft
  })
}

export async function importProducts (file: File): Promise<ProductDraft[]> {
  if (file.name.toLowerCase().endsWith('.xlsx')) {
    const { readSheet } = await import('read-excel-file/browser')
    const rows = await readSheet(file, 1)

    return draftsFromRows(rows.map((row) => row.map((cell) => String(cell ?? ''))))
  }

  return draftsFromRows(parseDelimited(await file.text()))
}
