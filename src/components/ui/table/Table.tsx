/* eslint-disable @typescript-eslint/no-explicit-any */
import type { TableProps } from '@/types/ui/tableTypes'
import { useLayoutEffect, useRef } from 'preact/hooks'

export function Table<T> ({ id: tableId, data, columns, getRowKey, class: className = '', stickyHeader, footerContent, emptyMessage, resetScrollOnDataChange, scrollResetKey, onScrollPositionChange }: TableProps<T>) {
  const cols = columns.map((c) => c.width || 'auto').join(' ')
  const scrollRef = useRef<HTMLDivElement>(null)
  const hasFooter = Boolean(footerContent)

  useLayoutEffect(() => {
    if (resetScrollOnDataChange && scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [data, resetScrollOnDataChange])

  useLayoutEffect(() => {
    if (scrollResetKey !== undefined && scrollRef.current) scrollRef.current.scrollTop = 0
  }, [scrollResetKey])

  return (
    <div
      id={tableId}
      class={`${className} ${hasFooter ? 'f' : ''} relative [.f]:grid grid-rows-[minmax(0,1fr)_auto] grid-cols-[minmax(0,1fr)]`}
    >
      <div ref={scrollRef} onScroll={event => onScrollPositionChange?.(event.currentTarget.scrollTop)} class='relative h-full min-h-0 min-w-0 w-full overflow-auto scrollbar-gutter-stable bg-inherit'>
        <div
          class='h-fit w-full min-w-fit grid [&_.cell]:not-[.last-row]:border-b [&_.cell]:border-b-base-content/10 bg-inherit'
          style={{ gridTemplateColumns: cols }}
        >

          {/* Cabecera */}
          { columns.map(({ key, header, align, headerClass = '' }) => (
            <div
              key={key}
              class={`${headerClass} ${stickyHeader ? 'sh' : ''} [.sh]:sticky top-0 z-3 cell header-row p-4 py-3 bg-inherit`}
              style={{ textAlign: align ?? undefined }}
            >
              <strong class='text-base-content/60'>{header}</strong>
            </div>
          )) }

          {/* Celdas */}
          { data.map((item, rowIndex, arr) => {
            const rowKey = getRowKey ? getRowKey(item, rowIndex) : (item as any).id ?? rowIndex
            const lastRow = rowIndex === arr.length - 1
            
            return (
              <div key={`${rowKey}`} class='contents group'>
                { columns.map(({ key: k, render, align, class: className = '' }) => {
                  const key = k.toString()
                  const fallbackToRender = (item as Record<string, any>)[key] 

                  return (
                    <div
                      key={`${rowKey}-${key}`}
                      class={`${className} ${lastRow ? 'last-row' : ''} cell body-row group/cell w-full p-4 flex flex-col justify-center text-base-content/70`}
                      style={{ placeItems: align ?? undefined, justifySelf: align ?? undefined }}
                    >
                      { render
                        ? render(item, rowIndex)
                        : <span class='line-clamp-2'>{fallbackToRender}</span>
                      }
                    </div>
                  ) })
                }
              </div>
            ) 
          }) }
        </div>
        { emptyMessage && data.length === 0 && (
          <div class='absolute inset-0 flex items-center justify-center pointer-events-none text-sm text-base-content/50'>
            {emptyMessage}
          </div>
        ) }
      </div>
      { hasFooter && (
        <footer class='h-fit w-full border-t border-base-content/20'>
          {footerContent}
        </footer>
      ) }
    </div>
  )
}
