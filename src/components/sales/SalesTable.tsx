import type { Sale } from '@/types/sales/saleTypes'
import type { TableColumn } from '@/types/ui/tableTypes'
import { formatDate } from '@/utils/time'
import { formatCurrency } from '@/utils/currencies'
import { getPaymentStatusColor, getSaleDocumentColor, getSaleStatusColor } from '@/utils/color'
import { getPaymentStatusLabel, getSaleDocumentLabel, getSaleStatusLabel } from '@/utils/labels'
import { PaginatedTable } from '../ui/table/PaginatedTable'

interface Props {
  sales: Sale[]
  query: string
  resetKey?: string
  results: Sale[] | null
  loading: boolean
  searching: boolean
}

const columns: TableColumn<Sale>[] = [
  {
    key: 'id',
    header: 'Comprobante',
    width: 'minmax(max-content, 1fr)',
    render: ({ id, documentNumber }) => (
      <div class='flex items-center gap-1'>
        #
        <a
          href={`/sales/${id}`}
          class='link link-hover font-semibold line-clamp-2 wrap-anywhere text-base-content'
        >
          {documentNumber ?? 'Sin numerar'}
        </a>
      </div>
    )
  },
  {
    key: 'documentType',
    header: 'Tipo',
    width: 'minmax(max-content, 1fr)',
    class: 'w-fit flex justify-center',
    render: ({ documentType, saleType }) => {
      const label = getSaleDocumentLabel(documentType, saleType)
      const color = getSaleDocumentColor(documentType, saleType)
      return <span class={`${color} badge badge-soft h-fit w-full text-center`}>{label}</span>
    }
  },
  {
    key: 'createdAt',
    header: 'Fecha',
    width: 'minmax(max-content, 1fr)',
    render: ({ createdAt }) => formatDate(createdAt)
  },
  {
    key: 'clientId',
    header: 'Cliente',
    width: '1fr',
    align: 'center',
    render: ({ clientId }) => clientId
      ? <strong class='font-semibold text-base-content'>Pepito Martínez</strong>
      : '—'
  },
  {
    key: 'status',
    header: 'Estado',
    width: '1fr',
    align: 'center',
    render: ({ status }) => {
      const label = getSaleStatusLabel(status)
      const color = getSaleStatusColor(status)
      return <span class={`${color} badge badge-soft h-fit w-full text-center`}>{label}</span>
    }
  },
  {
    key: 'paymentStatus',
    header: 'Pago',
    width: '1fr',
    align: 'center',
    render: ({ paymentStatus }) => {
      const color = getPaymentStatusColor(paymentStatus)
      const label = getPaymentStatusLabel(paymentStatus)
      return <span class={`${color} badge badge-soft h-fit w-full text-center`}>{label}</span>
    }
  },
  {
    key: 'total',
    header: 'Total',
    width: '1fr',
    align: 'end',
    render: ({ total, currency }) => (
      <strong class='font-semibold text-base-content'>{formatCurrency(total, currency)}</strong>
    )
  }
]

export function SalesTable ({ sales, results, query, loading, searching, resetKey }: Props) {
  return (
    <PaginatedTable
      id='sales-table'
      columns={columns}
      data={results ?? sales}
      loading={loading}
      searching={searching}
      resetKey={resetKey ?? query}
    />
  )
}
