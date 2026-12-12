export const PAGE_SIZES = [10, 20, 50, 100] as const

export type PageSize = typeof PAGE_SIZES[number]

export const DEFAULT_PAGE_SIZE: PageSize = 20

export function getPagination (
  total: number,
  requestedPage: number,
  pageSize: PageSize
) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pageCount, Math.max(1, requestedPage))
  const offset = (page - 1) * pageSize
  const end = Math.min(offset + pageSize, total)

  return {
    page,
    pageCount,
    offset,
    start: total === 0 ? 0 : offset + 1,
    end
  }
}

export type PageItem = number | 'start-gap' | 'end-gap'

export function getPageItems (page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1)

  if (page <= 4) return [1, 2, 3, 4, 5, 'end-gap', pageCount]

  if (page >= pageCount - 3) {
    return [1, 'start-gap', pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
  }

  return [1, 'start-gap', page - 1, page, page + 1, 'end-gap', pageCount]
}
