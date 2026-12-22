import { useSettings } from '@/stores/settingsStore'
import { useLayoutEffect, useMemo, useState } from 'preact/hooks'
import { getPagination, type PageSize } from '@/lib/search/pagination'
import { reconcileLiveRows, type IdentifiedRow } from '@/lib/search/liveRows'

export function usePagination<T extends IdentifiedRow> (data: T[], resetKey?: string) {
  const [pageSize, setPageSize] = useState<PageSize>(() => useSettings.getState().pageSize)
  const [selection, setSelection] = useState({ resetKey, page: 1 })
  const [baseline, setBaseline] = useState({ resetKey, data })
  const [scrolled, setScrolled] = useState(false)
  const [manual, setManual] = useState(0)

  const changedQuery = selection.resetKey !== resetKey
  const requestedPage = changedQuery ? 1 : selection.page
  const protect = !changedQuery && baseline.resetKey === resetKey && (requestedPage > 1 || scrolled)
  const live = useMemo(() => reconcileLiveRows(baseline.data, data, protect), [baseline.data, data, protect])
  const pagination = getPagination(live.rows.length, requestedPage, pageSize)
  const { page, pageCount, offset, end } = pagination
  const rows = useMemo(() => live.rows.slice(offset, end), [live.rows, offset, end])

  useLayoutEffect(() => {
    if (selection.resetKey !== resetKey || selection.page !== page) setSelection({ resetKey, page })
    if (changedQuery) setScrolled(false)
    if (!protect && (baseline.data !== data || baseline.resetKey !== resetKey)) {
      setBaseline({ resetKey, data })
    }
  }, [data, resetKey, page, protect, baseline, selection, changedQuery])

  function changePage (nextPage: number) {
    if (nextPage < 1 || nextPage > pageCount) return
    setScrolled(false)
    setSelection({ resetKey, page: nextPage })
  }

  function changePageSize (size: PageSize) {
    setScrolled(false)
    setPageSize(size)
    setSelection({ resetKey, page: 1 })
  }

  function applyPending () {
    setBaseline({ resetKey, data })
    setScrolled(false)
    setSelection({ resetKey, page: 1 })
    setManual(value => value + 1)
  }

  return {
    ...pagination,
    rows,
    pageSize,
    total: live.rows.length,
    pending: live.pending,
    added: live.added,
    applyPending,
    scrollResetKey: JSON.stringify([resetKey, page, pageSize, manual]),
    onScrollPositionChange: (top: number) => setScrolled(top > 4),
    changePage,
    changePageSize
  }
}
