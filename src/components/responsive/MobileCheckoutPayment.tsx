import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconCash, IconSend, IconTrash } from '@/components/ui/Icons'
import { Select, type SelectOption } from '@/components/ui/Select'
import { CURRENCIES } from '@/constants/currencyConstants'
import type { Payment } from '@/types/sales/saleTypes'
import type { RefObject, TargetedInputEvent } from 'preact'

interface Props {
  idx: number
  paymentMethod: Payment['paymentMethod']
  currency: Payment['currency']
  amount: string
  rest: number
  needsAPos: boolean
  paymentOptions: SelectOption[]
  terminals: string[]
  currencyRef: RefObject<HTMLSelectElement>
  amountRef: RefObject<HTMLInputElement>
  handleFillRest: () => void
  removePayment: () => void
  handleInput: (event: TargetedInputEvent<HTMLInputElement>) => void
  handleChangeMethod: (option: SelectOption) => void
  handleChangeCurrency: (option: SelectOption) => void
}

export function MobileCheckoutPayment ({ idx, paymentMethod, currency, amount, rest, needsAPos, paymentOptions, terminals, currencyRef, amountRef, handleFillRest, removePayment, handleInput, handleChangeMethod, handleChangeCurrency }: Props) {
  return (
    <div class='w-full flex flex-col gap-3 p-3 rounded-lg border border-base-content/20 bg-base-100'>
      <div class='h-fit w-full flex items-center gap-2'>
        <span class='text-sm text-base-content/50 font-semibold uppercase mr-auto'>Pago {idx + 1}</span>
        <Button fill='ghost' color='accent' size='sm' onClick={handleFillRest} disabled={rest >= 0}>
          <Icon class='size-4'>
            <IconCash />
          </Icon>
          <span>Resto</span>
        </Button>
        <Button fill='ghost' color='error' size='sm' shape='square' title='Eliminar pago' onClick={removePayment}>
          <Icon class='size-4'>
            <IconTrash />
          </Icon>
        </Button>
      </div>
      <div class='grid grid-cols-[minmax(0,1fr)_5.5rem] gap-2'>
        <Select
          options={paymentOptions}
          value={paymentMethod}
          class='h-11 w-full min-w-0 rounded-lg border-base-content/20 bg-base-200 text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
          onChange={handleChangeMethod}
        />
        <Select
          selectRef={currencyRef}
          options={CURRENCIES as unknown as string[]}
          value={currency}
          class='h-11 w-full min-w-0 rounded-lg border-base-content/20 bg-base-200 text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
          onChange={handleChangeCurrency}
        />
        <label class='input col-span-2 h-11 w-full min-w-0 rounded-lg border-base-content/20 bg-base-200 text-base-content'>
          <span class='text-sm text-base-content/60 shrink-0'>Importe</span>
          <input
            ref={amountRef}
            type='number'
            inputMode='decimal'
            class='text-right min-w-0 tabular-nums font-semibold'
            aria-label={`Importe del pago ${idx + 1}`}
            step={0.01}
            placeholder='Cantidad'
            min='0'
            value={amount}
            onInput={handleInput}
          />
        </label>
      </div>
      <div class='flex flex-col gap-2 border-t border-base-content/10 pt-3' hidden={!needsAPos}>
        <span class='text-xs text-base-content/50 font-semibold mr-auto'>Terminal POS</span>
        <Select
          options={terminals}
          class='h-11 w-full min-w-0 rounded-lg border-base-content/20 bg-base-200 text-base-content [&_option]:text-base-content/70 [&_option]:shr:text-base-content [&_option:checked]:text-base-content [&_option:checked]:font-semibold'
        />
        <Button size='sm' color='primary' class='w-full'>
          <Icon class='size-4'>
            <IconSend />
          </Icon>
          <span>Enviar al POS</span>
        </Button>
      </div>
    </div>
  )
}
