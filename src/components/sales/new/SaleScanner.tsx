import { ScanActions } from '@/components/ui/camera/CameraControls'
import { getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { scanMatches } from '@/lib/sales/scanMatches'
import { CameraModal } from '@/components/ui/camera/CameraModal'
import { MODALS } from '@/stores/modalStore'
import { ScanChoice } from './ScanChoice'
import { useSaleScanner } from '@/hooks/sales/useSaleScanner'

interface Props {
  products: ProductWithCodes[]
  disabled?: boolean
  onSelect: (id: string) => boolean
}

export function SaleScanner ({ products, disabled, onSelect }: Props) {
  const controller = useSaleScanner({ products, disabled, onSelect })
  const { feedback, pending, setPending, paused, setPaused, current, total, currency, add, undo, scan, reset } = controller

  return (
    <>
      { pending && (
        <ScanChoice
          code={pending}
          matches={scanMatches(products, pending)}
          choose={add}
          cancel={() => setPending('')}
        />
      ) }

      <CameraModal
        modal={MODALS.CAMERA_SALE}
        continuous
        blocked={disabled || paused || !!pending}
        lens={{ products, onSelect: add, disabled }}
        onOpen={reset}
        onClose={reset}
        onScan={scan}
      >
        <ScanActions
          sale
          paused={paused}
          toggle={() => setPaused(!paused)}
          message={feedback || 'Nueva venta'}
          total={getAmountToDisplayFromDefaultCurrency(total, currency, 2, 2)}
          error={feedback.startsWith('No se')}
          repeat={current && !disabled ? () => add(current.id) : undefined}
          undo={current && !disabled ? undo : undefined}
        />
      </CameraModal>
    </>
  )
}
