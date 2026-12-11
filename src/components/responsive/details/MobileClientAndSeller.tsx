import { Icon } from '@/components/ui/Icon'
import { IconChevron } from '@/components/ui/Icons'
import { Select, type SelectOption } from '@/components/ui/Select'
import { mockedCashiers as mockedSellers } from '@/mocks/cashiers'
import { useEffect, useState } from 'preact/hooks'

async function getSellers () {
  const sellers: SelectOption[] = [{ id: 'seller-fallback', label: '- Selecciona un vendedor -', default: true }, ...mockedSellers]
  return sellers
}

interface Props {
  client?: string | null
  onSelectClient?: () => void
}

export function MobileClientAndSeller ({ client = 'Poliedro Sánchez', onSelectClient }: Props) {
  const [sellerOptions, setSellerOptions] = useState<SelectOption[]>([{ id: 'default', label: '- Selecciona un vendedor -', default: true }])
  
  async function loadSellers () {
    const sellers = await getSellers()
    if (!sellers.length) return

    setSellerOptions(sellers)
  }
  
  useEffect(() => {
    loadSellers()
  }, [])

  const labelClass = 'text-xs font-medium text-base-content/60'

  return (
    <section class='flex flex-col gap-3'>
      <h2 class='text-sm font-semibold text-base-content/70'>Cliente y vendedor</h2>

      <div class='flex flex-col gap-1'>
        <span class={labelClass}>Cliente</span>
        <button
          type='button'
          aria-label={client ? `Cambiar cliente: ${client}` : 'Asignar cliente'}
          onClick={onSelectClient}
          class='w-full h-11 flex items-center justify-between gap-2 px-3 rounded-lg border border-base-content/20 bg-base-200 text-sm text-left active:bg-base-300'
        >
          <span class='min-w-0 truncate'>{client || 'Consumidor final'}</span>
          <Icon class='size-4 shrink-0 text-base-content/50'>
            <IconChevron direction='right' />
          </Icon>
        </button>
      </div>

      <label class='flex flex-col gap-1'>
        <span class={labelClass}>Vendedor</span>
        <Select
          options={sellerOptions}
          class='w-full min-w-0 h-11 rounded-lg border-base-content/20 bg-base-200 text-base-content'
        />
      </label>

      <label class='flex flex-col gap-1'>
        <span class={labelClass}>Observaciones</span>
        <textarea
          class='textarea w-full min-h-20 max-h-52 rounded-lg border-base-content/20 bg-base-200'
          placeholder='Agregar una nota...'
        />
      </label>
    </section>
  )
}
