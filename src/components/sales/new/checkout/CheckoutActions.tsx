import type { CheckoutController } from '@/hooks/sales/useCheckoutModal'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconDownload, IconPlus, IconPrinter } from '@/components/ui/Icons'
import { SaveSale } from './SaveSale'

export function CheckoutActions ({ controller }: { controller: CheckoutController }) {
  const { saveStatus, saveError, savedId, busy, documentError, notEnoughPayments, isLocked, canCheckout, handleDocument, handleSave, exit, retrying, handleRetry, leavePending } = controller

  return (
    <>
      { saveStatus === 'uncertain' ? (
        <>
          <div class='rounded-lg bg-warning/10 text-warning p-3 text-sm'>
            <p class='font-semibold mb-1'>
              No se pudo confirmar el guardado
            </p>

            <p>
              Reintentá la operación. Si Aegis ya la registró, recuperará la confirmación sin duplicarla.
            </p>
          </div>

          {saveError && <p role='alert' class='text-sm text-error wrap-anywhere'>{saveError}</p>}
          <Button color='primary' disabled={retrying} onClick={handleRetry}>
            {retrying ? 'Confirmando...' : 'Reintentar operación'}
          </Button>
          <Button fill='ghost' disabled={retrying} onClick={leavePending}>Dejar pendiente</Button>
        </>
      ) : (
        <>
           {documentError && <p role='alert' class='text-sm text-error'>{documentError}</p>}
          { saveError && (
            <div
              role='alert'
              class='rounded-lg bg-error/10 text-error p-3 text-sm'
            >
              {saveError}
            </div>
          ) }

          <div class='w-full flex items-center gap-2'>
            <Button
              fill='soft'
              shape='square'
              title='Imprimir'
              onClick={() => handleDocument('print')}
              disabled={saveStatus !== 'success' || !savedId || busy}
            >
              <Icon class='size-5'>
                <IconPrinter />
              </Icon>
            </Button>

            <Button
              fill='soft'
              shape='square'
              title='Descargar copia'
              onClick={() => handleDocument('download')}
              disabled={saveStatus !== 'success' || !savedId || busy}
            >
              <Icon class='size-5'>
                <IconDownload />
              </Icon>
            </Button>

            { saveStatus === 'success' ? (
              <Button
                color='secondary'
                fill='soft'
                class='flex-1'
                onClick={() => location.reload()}
              >
                <Icon class='size-5'>
                  <IconPlus />
                </Icon>

                <span>Nueva venta</span>
              </Button>
            ) : (
              <SaveSale
                color='secondary'
                fill='soft'
                class='flex-1'
                state={saveStatus}
                onSave={() => handleSave()}
                disabled={notEnoughPayments || isLocked || !canCheckout}
              >
                Guardar
              </SaveSale>
            ) }
          </div>

          { saveStatus === 'success' ? (
            <Button
              color='primary'
              class='w-full'
              onClick={exit}
            >
              Volver a ventas
            </Button>
          ) : (
            <SaveSale
              color='primary'
              class='w-full'
              state={saveStatus}
              onSave={() => handleSave(true)}
              disabled={notEnoughPayments || isLocked || !canCheckout}
            >
              Guardar y salir
            </SaveSale>
          ) }
        </>
      ) }
    </>
  )


}
