import { currencyOptions, documentOptions, getCashiers } from '@/components/sales/new/panel/SaleInfo'
import { Select, type SelectOption } from '@/components/ui/Select'
import { DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { DOCUMENT_TYPE, SALE_TYPE } from '@/constants/saleConstants'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { Currency } from '@/types/currencyTypes'
import { useEffect, useState } from 'preact/hooks'
import { Temporal } from 'temporal-polyfill'

export function MobileSaleInfo () {
  const [cashierOptions, setCashierOptions] = useState<SelectOption[]>([
    {
      id: 'default',
      label: '- Selecciona un cajero -',
      default: true
    }
  ])

  const setCurrency = useNewSaleStore((state) => state.setCurrency)
  const currency = useNewSaleStore((state) => state.currency)
  const documentType = useNewSaleStore((state) => state.documentType)
  const saleType = useNewSaleStore((state) => state.saleType)

  const isCredit = saleType === SALE_TYPE.CREDIT

  const documentOption = `${documentType ?? DOCUMENT_TYPE.RECEIPT}:${saleType ?? SALE_TYPE.IMMEDIATE}`


  async function loadCashiers () {
    const cashiers = await getCashiers()

    if (!cashiers.length) return

    setCashierOptions(cashiers)
  }

  function handleChangeDocumentType (option: SelectOption) {
    const document = documentOptions.find((document) => document.id === option.id)

    if (!document) return

    useNewSaleStore.setState({
      documentType: document.documentType,
      saleType: document.saleType
    })
  }
  
  useEffect(() => {
    loadCashiers()
  }, [])
  
  const fieldClass = 'w-full min-w-0 h-11 rounded-lg border-base-content/20 bg-base-200 text-base-content'
  const labelClass = 'text-xs font-medium text-base-content/60'

  return (
    <section class='flex flex-col gap-3'>
      <h2 class='text-sm font-semibold text-base-content/70'>Información de la venta</h2>

      <label class='flex flex-col gap-1'>
        <span class={labelClass}>Cajero</span>
        <Select options={cashierOptions} class={fieldClass} />
      </label>

      <div class='grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2'>
        <label class='flex min-w-0 flex-col gap-1'>
          <span class={labelClass}>Documento</span>
          <Select
            options={documentOptions}
            value={documentOption}
            class={fieldClass}
            onChange={handleChangeDocumentType}
          />
        </label>
        <label class='flex min-w-0 flex-col gap-1'>
          <span class={labelClass}>Moneda</span>
          <Select
            options={currencyOptions}
            value={currency ?? DEFAULT_CURRENCY}
            class={fieldClass}
            onChange={(option) => setCurrency(option.id as Currency)}
          />
        </label>
      </div>

      <div class={`grid gap-2 ${isCredit ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <label class='flex min-w-0 flex-col gap-1'>
          <span class={labelClass}>Creación</span>
          <input
            type='date'
            defaultValue={Temporal.Now.plainDateISO().toString()}
            class={`input ${fieldClass}`}
          />
        </label>
        <label class='flex min-w-0 flex-col gap-1' hidden={!isCredit}>
          <span class={labelClass}>Vencimiento</span>
          <input
            type='date'
            defaultValue={Temporal.Now.plainDateISO().add({ months: 1 }).toString()}
            class={`input ${fieldClass}`}
          />
        </label>
      </div>
    </section>
  )
}
