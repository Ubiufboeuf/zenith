import { getPageItems, PAGE_SIZES, type PageSize } from '@/lib/search/pagination'
import { Icon } from '../Icon'
import { IconChevron } from '../Icons'

interface Props {
  page: number
  pageCount: number
  pageSize: PageSize
  start: number
  end: number
  total: number
  disabled?: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: PageSize) => void
}

export function Pagination ({ page, pageCount, pageSize, start, end, total, disabled, onPageChange, onPageSizeChange }: Props) {
  return (
    <nav aria-label='Paginación' class='w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:text-sm'>
      <span class='text-base-content/60 tabular-nums' aria-live='polite'>
        { total === 0 ? '0 resultados' : (
          <>
            Mostrando <strong>{start}–{end}</strong> de <strong>{total}</strong>
          </>
        ) }
      </span>

      { pageCount > 1 && (
        <div class='flex items-center justify-center gap-1 order-last w-full sm:order-0 sm:w-auto'>
          <button
            type='button'
            class='btn btn-sm btn-square btn-ghost'
            aria-label='Página anterior'
            disabled={disabled || page === 1}
            onClick={() => onPageChange(page - 1)}
          >
            <Icon class='size-4'>
              <IconChevron direction='left' />
            </Icon>
          </button>

          <span class='sm:hidden tabular-nums'>
            Página {page} de {pageCount}
          </span>

          <div class='hidden sm:flex items-center gap-1'>
            { getPageItems(page, pageCount).map((item) => typeof item === 'number' ? (
              <button
                key={item}
                type='button'
                class={`btn btn-sm btn-square ${item === page ? 'btn-primary' : 'btn-ghost'}`}
                aria-label={`Página ${item}`}
                aria-current={item === page ? 'page' : undefined}
                disabled={disabled}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            ) : (
              <span key={item} class='px-1 text-base-content/50'>…</span>
            )) }
          </div>

          <button
            type='button'
            class='btn btn-sm btn-square btn-ghost'
            aria-label='Página siguiente'
            disabled={disabled || page === pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <Icon class='size-4'>
              <IconChevron direction='right' />
            </Icon>
          </button>
        </div>
      ) }

      <label class='flex items-center gap-2 text-base-content/60'>
        <span>Por página</span>

        <select
          class='select select-sm w-auto'
          value={pageSize}
          disabled={disabled}
          onChange={(event) => {
            const size = Number(event.currentTarget.value)
            const option = PAGE_SIZES.find((value) => value === size)

            if (option !== undefined) onPageSizeChange(option)
          }}
        >
          { PAGE_SIZES.map((size) => (
            <option key={size} value={size}>{size}</option>
          )) }
        </select>
      </label>
    </nav>
  )
}
