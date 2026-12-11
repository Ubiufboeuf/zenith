import { Select, type SelectOption } from '@/components/ui/Select'
import { CURRENCIES, DEFAULT_CURRENCY } from '@/constants/currencyConstants'
import { DOCUMENT_TYPE, DOCUMENT_TYPE_LABELS, SALE_TYPE, SALE_TYPE_LABELS } from '@/constants/saleConstants'
import { mockedCashiers } from '@/mocks/cashiers'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { Currency } from '@/types/currencyTypes'
import type { DocumentType, SaleType } from '@/types/sales/saleTypes'
import { useEffect, useState } from 'preact/hooks'
import { Temporal } from 'temporal-polyfill'

interface DocumentOption extends SelectOption {
  documentType: DocumentType
  saleType: SaleType
}

export const currencyOptions = [...CURRENCIES]

export const documentOptions: DocumentOption[] = Object.values(DOCUMENT_TYPE)
  .flatMap((documentType) => (
    Object.values(SALE_TYPE).map((saleType) => ({
      id: `${documentType}:${saleType}`,
      label: `${DOCUMENT_TYPE_LABELS[documentType]} ${SALE_TYPE_LABELS[saleType]}`,
      documentType,
      saleType
    }))
  ))

export async function getCashiers () {
  const cashiers: SelectOption[] = [
    {
      id: 'cashier-fallback',
      label: '- Selecciona un cajero -',
      default: true
    },
    ...mockedCashiers
  ]

  return cashiers
}

export function SaleInfo () {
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

  return (
    <div class='flex flex-col gap-2'>
      <Select
        options={cashierOptions}
        class='select-sm text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
      />
      <div class='flex gap-2'>
        <Select
          options={documentOptions}
          value={documentOption}
          class='text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
          onChange={handleChangeDocumentType}
        />
        <Select
          options={currencyOptions}
          value={currency ?? DEFAULT_CURRENCY}
          class='w-32 text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
          onChange={(option) => setCurrency(option.id as Currency)}
        />
      </div>
      <div class='flex justify-between gap-2'>
        <label class='flex-1'>
          <span class='text-xs font-semibold text-base-content/60'>Creación</span>
          <input
            type='date'
            defaultValue={Temporal.Now.plainDateISO().toString()}
            class='input input-sm'
          />
        </label>
        <label class='flex-1' hidden={!isCredit}>
          <span class='text-xs font-semibold text-base-content/60'>Vencimiento</span>
          <input
            type='date'
            defaultValue={Temporal.Now.plainDateISO().add({ months: 1 }).toString()}
            class='input input-sm'
          />
        </label>
      </div>
    </div>
  )
}
