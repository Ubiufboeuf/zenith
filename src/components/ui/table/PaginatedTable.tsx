import type { TableColumn } from '@/types/ui/tableTypes'
import type { IdentifiedRow } from '@/lib/search/liveRows'
import { usePagination } from '@/hooks/usePagination'
import { Icon } from '../Icon'
import { IconTable } from '../Icons'
import { Pagination } from '../search/Pagination'
import { Table } from './Table'

interface Props<T> {
  id: string
  columns: TableColumn<T>[]
  data: T[]
  loading: boolean
  searching: boolean
  resetKey?: string
}

export function PaginatedTable<T extends IdentifiedRow> ({ id, columns, data, loading, searching, resetKey }: Props<T>) {
  const pagination = usePagination(data, resetKey)
  const { rows, page, pageCount, pageSize, start, end, total, changePage, changePageSize } = pagination

  return (
    <div
      class='relative w-full flex-1 min-h-0 min-w-0 overflow-hidden'
      aria-busy={loading || searching}
      inert={searching}
    >
      <div
        class={`${loading ? '' : 'hide'} absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-lg border border-base-content/20 bg-base-300 transition-all duration-300 transition-discrete opacity-100 [.hide]:opacity-0`}
        hidden={!loading}
      >
        <Icon class='size-12 text-gray-400 animate-pulse'>
          <IconTable />
        </Icon>
        <span class='text-sm text-base-content/60'>
          Cargando...
        </span>
      </div>

      <Table
        id={id}
        columns={columns}
        data={rows}
        class='h-full w-full text-sm rounded-lg overflow-hidden border border-base-content/20 bg-base-100 [&_.group:hover_.body-row]:bg-base-200 [&_.body-row]:transition-colors'
        stickyHeader
        scrollResetKey={pagination.scrollResetKey}
        onScrollPositionChange={pagination.onScrollPositionChange}
        emptyMessage={loading || searching ? undefined : 'No se encontraron resultados'}
        footerContent={(
          <Pagination
            page={page}
            pageCount={pageCount}
            pageSize={pageSize}
            start={start}
            end={end}
            total={total}
            pending={pagination.pending}
            added={pagination.added}
            onApplyPending={pagination.applyPending}
            disabled={loading}
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
          />
        )}
      />
    </div>
  )
}
