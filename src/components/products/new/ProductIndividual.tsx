import { useState } from 'preact/hooks'
import { BarcodeScanner } from '@/components/ui/BarcodeScanner'
import { CodeDestination } from './CodeDestination'
import { scanProductCode } from '@/lib/products/scanProductCode'
import type { DraftErrors, ProductDraft } from '@/lib/products/productDraft'
import { ProductField, ProductPriceField } from './ProductFields'
import { ProductCodesEditor } from './ProductCodesEditor'
import { ProductImagesEditor } from './ProductImagesEditor'

interface Props {
  draft: ProductDraft
  errors: DraftErrors
  onChange: (changes: Partial<ProductDraft>) => void
}

export function ProductIndividual (props: Props) {
  const { draft, errors, onChange } = props
  const [scanning, setScanning] = useState(false)
  const [code, setCode] = useState('')
  const [feedback, setFeedback] = useState('')
  return (
    <div class='grid gap-4 items-start xl:grid-cols-[minmax(0,1fr)_320px]'>
      <div class='flex flex-col gap-4 min-w-0'>
        <section class='rounded-xl border border-base-content/15 bg-base-100 p-5 flex flex-col gap-4'>
          <h2 class='font-semibold'>Información general</h2>
          <ProductField {...props} field='title' label='Título' placeholder='Ej. AMD Ryzen 7 7800X3D' required />

          <ProductField {...props} field='subtitle' label='Subtítulo' placeholder='Descripción corta o especificaciones' />
          <div class='grid gap-3 sm:grid-cols-2'>
            <ProductField {...props} field='brand' label='Marca' placeholder='Ej. AMD' />
            <ProductField {...props} field='category' label='Categoría' placeholder='Ej. Procesadores' />
            <div class='sm:col-span-2'><ProductField {...props} field='provider' label='Proveedor' placeholder='Proveedor o distribuidor' /></div>
          </div>
        </section>
        <section class='rounded-xl border border-base-content/15 bg-base-100 p-5 flex flex-col gap-4'>
          <h2 class='font-semibold'>Precios e inventario</h2>
          <div class='grid gap-3 sm:grid-cols-2'>
            <ProductPriceField {...props} field='costPrice' currency='costCurrency' label='Precio de costo' />
            <ProductPriceField {...props} field='salePrice' currency='saleCurrency' label='Precio de venta' />
            <ProductField {...props} field='stock' label='Stock inicial' numeric />
          </div>
        </section>
        <section class='rounded-xl border border-base-content/15 bg-base-100 p-5'>
          <div class='flex items-end gap-2 mb-4'>
            <div class='flex-1 min-w-0'><ProductField {...props} field='mainCode' label='Código principal' placeholder='Ej. 900010' required /></div>
            <button type='button' class='btn btn-soft' onClick={() => { setFeedback(''); setScanning(true) }}>Escanear</button>
          </div>
          {scanning && <BarcodeScanner onScan={value => { setScanning(false); setCode(value.trim()) }} onClose={() => setScanning(false)} />}
          {code && <CodeDestination main={draft.mainCode} code={code} cancel={() => setCode('')} choose={target => {
            try {
              onChange(scanProductCode(draft, code, target))
              setFeedback('')
            } catch (err) { setFeedback((err as Error).message) }
            setCode('')
          }} />}
          {feedback && <p role='alert' class='text-error text-sm'>{feedback}</p>}
          <ProductCodesEditor main={draft.mainCode} promote={id => {
            const selected = draft.codes.find(c => c.id === id)
            if (!selected?.code.trim()) return
            onChange({ mainCode: selected.code.trim(), codes: draft.mainCode.trim()
              ? draft.codes.map(c => c.id === id ? { ...c, code: draft.mainCode.trim() } : c)
              : draft.codes.filter(c => c.id !== id) })
          }} codes={draft.codes} error={errors.codes} onChange={(codes) => onChange({ codes })} />
        </section>
      </div>
      <section class='rounded-xl border border-base-content/15 bg-base-100 p-4 xl:sticky xl:top-20'>
        <ProductImagesEditor
          images={draft.images}
          error={errors.images}
          onChange={(images) => onChange({ images })}
        />
      </section>
    </div>
  )
}
