import type { SaleFull } from '@/types/sales/saleTypes'

export type Paper = 'A4' | '80mm' | '58mm'

export function validateSale (sale: SaleFull, id: string) {
  if (!sale || sale.id !== id || sale.status !== 'COMPLETED') {
    throw new Error('Solo se pueden imprimir ventas confirmadas.')
  }

  if (!['INVOICE', 'RECEIPT'].includes(sale.documentType) || !['IMMEDIATE', 'CREDIT'].includes(sale.saleType)) {
    throw new Error('Tipo de venta desconocido.')
  }

  const validCurrency = (code: string) => /^[A-Z]{3}$/.test(code)
  if (!validCurrency(sale.currency) || !Number.isFinite(Date.parse(sale.createdAt)) ||
    ![sale.total, sale.subtotal, sale.totalDiscount, sale.taxableNet, sale.exemptNet, sale.ivaAmount].every(Number.isSafeInteger) ||
    sale.subtotal - sale.totalDiscount !== sale.total ||
    sale.taxableNet + sale.exemptNet + sale.ivaAmount !== sale.total) {
    throw new Error('Revisá los totales y la fecha de la venta.')
  }

  if (!sale.details?.length || sale.details.some(d =>
    d.saleId !== id || !d.snapshot?.title?.trim() || !validCurrency(d.currency) ||
    !Number.isSafeInteger(d.unitPriceAtMoment) || !Number.isFinite(d.quantity) || d.quantity <= 0 ||
    !Number.isFinite(d.discount) || d.discount < 0 || d.discount > 100 || !Number.isFinite(d.ivaRate)
  )) throw new Error('El detalle de la venta está incompleto.')

  if (!Array.isArray(sale.payments) || sale.payments.some(p =>
    p.saleId !== id || !validCurrency(p.currency) || !Number.isSafeInteger(p.amountPaid) || !p.paymentMethod
  )) throw new Error('No se pudieron verificar los pagos.')
}


type Align = 'start' | 'middle' | 'end'

export async function createSaleDocument (sale: SaleFull, paper: Paper) {
  validateSale(sale, sale.id)
  const invoice = sale.documentType === 'INVOICE'
  if (invoice ? paper !== 'A4' : !['80mm', '58mm'].includes(paper)) throw new Error('Papel incompatible')
  const { PDFDocument, StandardFonts } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const allowed = new Set(normal.getCharacterSet())
  const clean = (value: string) => Array.from(value.normalize('NFC'), c => allowed.has(c.codePointAt(0)!) ? c : '?').join('')
  const width = invoice ? 210 : parseInt(paper)
  const mm = 72 / 25.4
  const pages: string[] = []
  const warning = 'PRUEBA · SIN VALOR FISCAL'
  const date = new Intl.DateTimeFormat('es-UY', { timeZone: 'America/Montevideo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(sale.createdAt))
  const form = sale.saleType === 'CREDIT' ? 'Crédito' : 'Contado'
  const money = (n: number) => (n / 100).toLocaleString('es-UY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const labels: Record<string, string> = { CASH: 'Efectivo', CREDIT_CARD: 'Crédito', DEBIT_CARD: 'Débito', BANK_TRANSFER: 'Transferencia' }
  const payments = sale.payments.map(p => (Object.hasOwn(labels, p.paymentMethod) ? labels[p.paymentMethod] : p.paymentMethod) + ' · ' + p.currency + ' ' + money(p.amountPaid))
  const totals: [string, number][] = [['Subtotal', sale.subtotal], ['Descuento total', -sale.totalDiscount || 0]]
  if (invoice) totals.push(['Neto gravado', sale.taxableNet], ['Exento', sale.exemptNet], ['IVA', sale.ivaAmount])
  totals.push(['TOTAL ' + sale.currency, sale.total])
  const ref = 'Venta interna ' + sale.id.slice(0, 8)
  const rows = sale.details.map(d => ({
    title: d.snapshot.title + (d.discount ? ' · Desc. ' + d.discount + '%' : ''),
    qty: String(d.quantity).replace('.', ','),
    unit: d.currency + ' ' + money(d.unitPriceAtMoment),
    gross: d.currency + ' ' + money(Math.round(d.quantity * d.unitPriceAtMoment))
  }))

  function wrap (value: string, max: number, size = 3.5) {
    const result: string[] = []
    let line = ''
    for (const c of clean(value)) {
      if (normal.widthOfTextAtSize(line + c, size) > max) {
        const split = line.lastIndexOf(' ')
        result.push(split > 0 ? line.slice(0, split) : line)
        line = split > 0 ? line.slice(split + 1) : ''
      }
      line += c
    }
    return [...result, line]
  }

  function sheet (height: number) {
    const page = pdf.addPage([width * mm, height * mm])
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="white"/>`
    function text (x: number, y: number, value: string, size = 3.5, heavy = false, align: Align = 'start', max = width - 10) {
      const font = heavy ? bold : normal
      const s = clean(value)
      const length = font.widthOfTextAtSize(s, 1)
      const scale = Math.min(size, max / (length || 1))
      const left = x - length * scale * (align === 'end' ? 1 : align === 'middle' ? 0.5 : 0)
      page.drawText(s, { font, size: scale * mm, x: left * mm, y: (height - y) * mm })
      const escaped = s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      svg += `<text x="${x}" y="${y}" font-size="${scale}" font-weight="${heavy ? 700 : 400}" text-anchor="${align}">${escaped}</text>`
    }
    function line (x: number, y: number, a: number, b: number) {
      page.drawLine({ start: { x: x * mm, y: (height - y) * mm }, end: { x: a * mm, y: (height - b) * mm }, thickness: 0.55 })
      svg += `<path d="M${x} ${y}L${a} ${b}" stroke="black" stroke-width=".194"/>`
    }
    function box (x: number, y: number, w: number, h: number) {
      line(x, y, x + w, y)
      line(x, y + h, x + w, y + h)
      line(x, y, x, y + h)
      line(x + w, y, x + w, y + h)
    }
    return { text, line, box, finish: () => pages.push(svg + '</svg>') }
  }

  if (invoice) {
    const groups: { lines: string[], item: typeof rows[number], h: number }[][] = [[]]
    let used = 0
    for (const item of rows) {
      const lines = wrap(item.title, 98)
      const h = 3 + lines.length * 4
      if (h > 126) throw new Error('Descripción demasiado larga para la hoja')
      if (used + h > 126) {
        groups.push([])
        used = 0
      }
      groups[groups.length - 1]!.push({ lines, item, h })
      used += h
    }
    const pay = payments.flatMap(p => wrap(p, 90))
    if (pay.length > 30) throw new Error('Demasiados pagos para esta plantilla')
    if (used + Math.max(42, 10 + pay.length * 4) > 160) {
      const last = groups[groups.length - 1]!
      const row = last.pop()!
      if (!last.length || row.h + 10 + pay.length * 4 > 160) throw new Error('El resumen excede el espacio de la hoja')
      groups.push([row])
    }
    groups.forEach((group, i) => {
      const { text, line, box, finish } = sheet(297)
      text(12, 19, 'ZENITH', 6, true)
      text(12, 26, 'Emisor de prueba', 4, true)
      text(12, 32, ref)
      ;['RUT sin informar', 'Factura de prueba', form].forEach((v, j) => text(198, 17 + j * 8, v, j === 1 ? 6 : 5, true, 'end'))
      line(12, 44, 198, 44)
      box(12, 49, 60, 15)
      text(42, 55, 'RUT COMPRADOR', 4.6, true, 'middle')
      text(42, 62, 'Sin informar', 4.4, true, 'middle')
      text(134, 58, 'FECHA', 3.7, true, 'end')
      box(138, 49, 60, 15)
      line(138, 56, 198, 56)
      date.split('/').forEach((v, j) => {
        if (j) line(138 + j * 20, 49, 138 + j * 20, 64)
        text(148 + j * 20, 54, ['DÍA', 'MES', 'AÑO'][j]!, 3.3, true, 'middle')
        text(148 + j * 20, 62, v, 4, false, 'middle')
      })
      text(12, 73, 'NOMBRE', 3.5, true)
      text(12, 81, 'DOMICILIO', 3.5, true)
      for (const y of [73, 81]) {
        text(40, y, 'Sin informar')
        line(39, y + 1.5, 198, y + 1.5)
      }
      text(12, 91, warning + ' · SIN VALIDACIÓN DE LA DGI', 3.8, true)
      text(198, 91, 'Página ' + (i + 1) + ' de ' + groups.length, 3.5, false, 'end')
      const end = 109 + group.reduce((a, r) => a + r.h, 0)
      box(12, 95, 186, end - 95)
      for (const x of [35, 139, 168]) line(x, x === 168 ? 102 : 95, x, end)
      line(139, 102, 198, 102)
      text(23.5, 103, 'CANT.', 3.4, true, 'middle')
      text(87, 103, 'DETALLE', 3.4, true, 'middle')
      text(168, 100, 'PRECIO', 3.4, true, 'middle')
      text(153.5, 107, 'UNITARIO', 3.4, true, 'middle')
      text(183, 107, 'TOTAL', 3.4, true, 'middle')
      let y = 109
      for (const { lines, item, h } of group) {
        line(12, y, 198, y)
        text(23.5, y + 5, item.qty, 3.5, false, 'middle', 20)
        lines.forEach((v, j) => text(38, y + 5 + j * 4, v))
        text(166, y + 5, item.unit, 3.5, false, 'end', 25)
        text(196, y + 5, item.gross, 3.5, false, 'end', 26)
        y += h
      }
      if (i === groups.length - 1) {
        text(12, y + 6, 'Pagos registrados', 3.6, true)
        pay.forEach((v, j) => text(12, y + 11 + j * 4, v))
        totals.forEach(([label, value], j) => {
          const top = y + j * 7
          text(165, top + 5, label, 3.6, j === 5, 'end')
          box(168, top, 30, 7)
          text(195, top + 5, money(value), 3.6, j === 5, 'end', 25)
        })
      }
      text(12, 277, 'Venta · ' + sale.id, 3.4)
      text(12, 284, 'Importes por línea antes de descuentos · Sin CAE ni sello digital', 3.3)
      box(137, 273, 61, 14)
      text(167.5, 279, 'SIN VALOR FISCAL', 4.3, true, 'middle')
      text(167.5, 285, 'Sin validación de la DGI', 3.6, true, 'middle')
      finish()
    })
  } else {
    const items = rows.map(r => ({ ...r, lines: wrap(r.title, width - 10) }))
    const pay = payments.flatMap(p => wrap(p, width - 10))
    const height = 136 + items.reduce((n, r) => n + 9 + 4 * r.lines.length, 0) + pay.length * 5
    if (height > 5000) throw new Error('El ticket excede el largo máximo')
    const { text, line, box, finish } = sheet(height)
    const mid = (y: number, s: string, size = 3.6) => text(width / 2, y, s, size, true, 'middle')
    mid(11, 'ZENITH', 5.5)
    mid(18, 'Emisor de prueba')
    mid(25, 'RUT sin informar')
    mid(32, 'Ticket de prueba', 4.6)
    mid(39, ref)
    mid(46, form, 4.2)
    box(5, 51, width - 10, 11)
    mid(58, 'CONSUMO FINAL', 4.4)
    mid(69, date)
    mid(75, warning)
    mid(80, 'Sin validación de la DGI')
    line(5, 84, width - 5, 84)
    let y = 90
    for (const item of items) {
      for (const v of item.lines) {
        text(5, y, v)
        y += 4
      }
      text(5, y + 1, item.qty + ' × ' + item.unit, 3.4, false, 'start', (width - 12) * 0.53)
      text(width - 5, y + 1, item.gross, 3.4, true, 'end', (width - 12) * 0.47)
      y += 9
    }
    line(5, y - 3, width - 5, y - 3)
    for (const [label, value] of totals) {
      text(5, y + 3, label, 3.5, true, 'start', 25)
      text(width - 5, y + 3, money(value), 3.5, true, 'end', width - 36)
      y += 6
    }
    for (const v of pay) {
      text(5, y + 4, v)
      y += 5
    }
    box(5, y + 9, width - 10, 13)
    mid(y + 14, 'SIN VALOR FISCAL')
    mid(y + 19, 'Sin validación de la DGI')
    finish()
  }
  return { pages, width, height: pdf.getPage(0).getHeight() / mm, blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }) }
}
