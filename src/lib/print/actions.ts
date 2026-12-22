import { useSettings } from '@/stores/settingsStore'
import type { SaleFull } from '@/types/sales/saleTypes'
import { createSaleDocument } from './sale'

type Options = { data: SaleFull } & (
  | { type: 'INVOICE', paper: 'A4' }
  | { type: 'RECEIPT', paper: '58mm' | '80mm' }
)

export async function createDocument ({ type, paper, data }: Options) {
  const file = await createSaleDocument({ ...data, documentType: type }, paper)
  const name = `${type === 'INVOICE' ? 'factura' : 'ticket'}-prueba-${data.id}.pdf`

  function download () {
    const link = document.createElement('a')
    const url = URL.createObjectURL(file.blob)
    link.href = url
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  }

  function print () {
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;border:0;width:1px;height:1px'
    frame.setAttribute('aria-hidden', 'true')
    document.body.append(frame)
    const view = frame.contentWindow
    const target = frame.contentDocument
    if (!target || !view) {
      frame.remove()
      throw new Error('No se pudo iniciar la impresión.')
    }

    const timeout = window.setTimeout(() => frame.remove(), 300000)
    function cleanup () {
      window.clearTimeout(timeout)
      frame.remove()
    }

    try {
      const style = target.createElement('style')
      style.textContent = `@page{size:${file.width}mm ${file.height}mm;margin:0}body{margin:0}svg{display:block;break-after:page;height:${file.height - 0.15}mm}svg:last-child{break-after:auto}`
      target.head.append(style)
      target.body.innerHTML = file.pages.join('')
      view.addEventListener('afterprint', cleanup, { once: true })
      view.print()
    } catch (error) {
      cleanup()
      throw error
    }
  }

  return { blob: file.blob, download, print }
}

export function saleDocument (data: SaleFull, roll: '58mm' | '80mm' = useSettings.getState().roll) {
  return data.documentType === 'INVOICE'
    ? createDocument({ type: 'INVOICE', paper: 'A4', data })
    : createDocument({ type: 'RECEIPT', paper: roll, data })
}
