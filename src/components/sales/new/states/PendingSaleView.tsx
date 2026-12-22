import { LinkButton } from '@/components/ui/LinkButton'
import { Button } from '@/components/ui/Button'
import { Table } from '@/components/ui/table/Table'
import { DOCUMENT_TYPE_LABELS, SALE_TYPE_LABELS } from '@/constants/saleConstants'
import type { PendingSale } from '@/types/sales/pendingSaleTypes'
import type { SalePayload } from '@/types/sales/saleTypes'
import type { TableColumn } from '@/types/ui/tableTypes'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { formatCurrency } from '@/utils/currencies'

interface Props {
  pending: PendingSale
  saveError: string
  isRetrying: boolean
  onRetry: () => void
}

type PendingDetail = SalePayload['details'][number]

const paymentLabels: Record<string, string> = {
  CASH: 'Efectivo',
  DEBIT_CARD: 'Débito',
  CREDIT_CARD: 'Crédito',
  BANK_TRANSFER: 'Transferencia'
}

function getProduct (snapshot: string): Partial<ProductWithCodes> | undefined {
  try {
    const parsed: unknown = JSON.parse(snapshot)

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return

    return parsed as Partial<ProductWithCodes>
  } catch {
    return undefined
  }
}

const columns: TableColumn<PendingDetail>[] = [
  {
    key: 'productId', header: 'Producto', width: 'minmax(240px, 1fr)', render: ({ snapshot, productId }) => {
      const product = getProduct(snapshot)
      const code = Array.isArray(product?.codes) ? product.codes.find((c) => c?.isMain)?.code : undefined

      return (
        <div class='flex flex-col gap-0.5'>
          <strong class='text-base-content font-semibold wrap-anywhere'>
            {code ? `${code} · ` : ''}{product?.title || productId}
          </strong>
          { product?.subtitle && <span class='text-xs text-base-content/50'>{product.subtitle}</span> }
        </div>
      )
    }
  },
  { key: 'quantity', header: 'Cantidad', width: '96px', align: 'center' },
  { key: 'unitPriceAtMoment', header: 'Precio unitario', width: 'max-content', align: 'end', render: (item) => formatCurrency(item.unitPriceAtMoment, item.currency) },
  { key: 'ivaRate', header: 'IVA', width: '80px', align: 'center', render: (item) => `${item.ivaRate}%` },
  { key: 'discount', header: 'Descuento', width: '100px', align: 'end', render: (item) => `${item.discount}%` },
  {
    key: 'amount', header: 'Importe con IVA', width: 'max-content', align: 'end', render: (item) => (
      <strong class='text-base-content'>
        {formatCurrency(item.quantity * item.unitPriceAtMoment * (1 - item.discount / 100), item.currency)}
      </strong>
    )
  }
]

function SummaryRow ({ label, value }: { label: string, value: string }) {
  return (
    <div class='flex items-center justify-between gap-2 text-sm'>
      <span class='text-base-content/70'>{label}</span>
      <span class='font-medium text-end'>{value}</span>
    </div>
  )
}

export function PendingSaleView ({ pending, saveError, isRetrying, onRetry }: Props) {
  const { payload } = pending
  const { currency } = payload

  return (
    <>
      <section class='flex-1 min-w-0 min-h-0 flex flex-col gap-3 p-4'>
        <div class='alert alert-warning alert-soft items-start shrink-0'>
          <div class='flex flex-col gap-1'>
            <strong class='w-full flex flex-1'>Venta pendiente de confirmación</strong>
            <span class='text-sm'>
              Reintentá la operación para recuperar su confirmación. Aegis evita duplicar una venta ya registrada.
            </span>
          </div>
        </div>
        <div class='flex items-center justify-between gap-2 flex-wrap'>
          <strong>Productos</strong>
          <span class='text-xs text-base-content/60'>Solo lectura · Importes antes del descuento general</span>
        </div>
        <Table
          id='pending-sale-products'
          data={payload.details}
          columns={columns}
          class='flex-1 min-h-0 w-full text-sm rounded-lg *:rounded-lg [&_.cell]:p-2 overflow-hidden border border-base-content/20 bg-base-100'
          stickyHeader
        />
      </section>
      <section class='relative w-76 min-w-76 h-full min-h-0 flex flex-col border-l border-base-content/20 bg-base-100'>
        <div class='flex-1 min-h-0 overflow-y-auto scrollbar-gutter-stable flex flex-col gap-5 p-4'>
          <div class='flex flex-col gap-2'>
            <span class='badge badge-warning badge-soft'>Pendiente de confirmación</span>
            <strong>{DOCUMENT_TYPE_LABELS[payload.documentType]} {SALE_TYPE_LABELS[payload.saleType]}</strong>
            <SummaryRow label='Moneda' value={currency} />
            <SummaryRow label='Fecha de envío' value={new Date(pending.createdAt).toLocaleString('es-UY')} />
          </div>
          <div class='flex flex-col gap-2'>
            <strong class='text-sm border-b border-base-content/20 pb-1'>Resumen</strong>
            <SummaryRow label='Subtotal' value={formatCurrency(payload.subtotal, currency)} />
            <SummaryRow label='Descuentos' value={formatCurrency(payload.totalDiscount, currency)} />
            <SummaryRow label='Descuento general' value={formatCurrency(payload.generalDiscountAmount, currency)} />
            <SummaryRow label='Neto gravado' value={formatCurrency(payload.taxableNet, currency)} />
            <SummaryRow label='Neto exento' value={formatCurrency(payload.exemptNet, currency)} />
            <SummaryRow label='IVA' value={formatCurrency(payload.ivaAmount, currency)} />
            <div class='flex items-center justify-between gap-2 border-t border-base-content/20 pt-2'>
              <strong>Total</strong>
              <strong class='text-xl text-primary'>{formatCurrency(payload.total, currency)}</strong>
            </div>
          </div>
          <div class='flex flex-col gap-2'>
            <strong class='text-sm border-b border-base-content/20 pb-1'>Pagos</strong>
            { payload.payments.map((payment, index) => (
              <div key={index} class='rounded-lg border border-base-content/15 p-3 flex flex-col gap-1'>
                <SummaryRow
                  label={paymentLabels[payment.paymentMethod] ?? payment.paymentMethod}
                  value={formatCurrency(payment.amountPaid, payment.currency)}
                />
                <span class='text-xs text-base-content/60'>{payment.currency}</span>
                { payment.reference && <span class='text-xs wrap-anywhere'>Referencia: {payment.reference}</span> }
              </div>
            )) }
            { !payload.payments.length && <span class='text-sm text-base-content/60'>Sin pagos registrados en la operación.</span> }
          </div>
          { payload.notes && <div class='flex flex-col gap-1'>
            <strong class='text-sm'>Notas / Observaciones</strong>
            <span class='text-sm whitespace-pre-wrap wrap-anywhere'>{payload.notes}</span>
          </div> }
        </div>
        <div class='shrink-0 flex flex-col gap-2 p-4 border-t border-base-content/20 bg-base-100'>
          { saveError && <span role='alert' class='text-sm text-error wrap-anywhere'>{saveError}</span> }
          <Button color='primary' width='block' disabled={isRetrying} onClick={onRetry}>
            {isRetrying ? 'Confirmando...' : 'Reintentar operación'}
          </Button>
          {isRetrying ? <Button fill='ghost' width='block' disabled>Volver a ventas</Button> : (
            <LinkButton fill='ghost' width='block' href='/sales'>Volver a ventas</LinkButton>
          )}
        </div>
      </section>
    </>
  )
}
