import { useLayoutEffect, useMemo, useState } from 'preact/hooks'
import { DEFAULT_PAGE_SIZE, getPagination, type PageSize } from '@/lib/search/pagination'

export function usePagination<T> (data: T[], resetKey?: string) {
  const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE)
  const [selection, setSelection] = useState({ data, resetKey, page: 1 })

  const requestedPage = selection.data === data && selection.resetKey === resetKey
    ? selection.page
    : 1

  const pagination = getPagination(data.length, requestedPage, pageSize)
  const { page, pageCount, offset, end } = pagination

  const rows = useMemo(() => data.slice(offset, end), [data, offset, end])

  useLayoutEffect(() => {
    setSelection((previous) => {
      if (previous.data === data && previous.resetKey === resetKey && previous.page === page) {
        return previous
      }

      return { data, resetKey, page }
    })
  }, [data, resetKey, page])

  function changePage (nextPage: number) {
    if (nextPage < 1 || nextPage > pageCount) return

    setSelection({ data, resetKey, page: nextPage })
  }

  function changePageSize (size: PageSize) {
    setPageSize(size)
    setSelection({ data, resetKey, page: 1 })
  }

  return {
    ...pagination,
    rows,
    pageSize,
    total: data.length,
    changePage,
    changePageSize
  }
}
