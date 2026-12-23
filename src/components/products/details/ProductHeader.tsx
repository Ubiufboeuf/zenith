import type { ProductDetailsSectionProps } from '@/types/products/productTypes'
import { useClipboard } from '@/hooks/useClipboard'
import { Icon } from '@/components/ui/Icon'
import { IconClipboard, IconCheck, IconX } from '@/components/ui/Icons'

export function ProductHeader ({ product }: ProductDetailsSectionProps) {
  const { copy, copied, failed } = useClipboard()

  const mainCode = product?.codes.find((code) => code?.isMain)

  return (
    <header class='flex items-start justify-between gap-4 min-w-0'>
      <div class='flex flex-col gap-1.5 min-w-0 flex-1'>
        {!product ? (
          <>
            <div class='skeleton h-9 w-3/4 max-w-lg' />
            <div class='skeleton h-5 w-1/2 max-w-xs' />
          </>
        ) : (
          <>
            <h1 class='text-2xl sm:text-3xl font-semibold tracking-tight wrap-anywhere'>
              {product.title}
            </h1>

            {product.subtitle && (
              <p class='text-sm sm:text-base text-base-content/60 wrap-anywhere'>
                {product.subtitle}
              </p>
            )}
          </>
        )}
      </div>

      <div class='flex flex-col sm:flex-row items-end sm:items-center gap-3 shrink-0 max-w-1/2'>
        {product && <a href={'/products/' + product.id + '/edit'} class='btn btn-sm btn-outline'>Editar</a>}
        {!product ? (
          <div class='skeleton h-5 w-24 mt-2' />
        ) : mainCode && (
          <button
            type='button'
            class='flex items-center gap-2 min-w-0 text-sm text-base-content/60 shr:text-base-content transition-colors cursor-pointer'
            title='Copiar código principal'
            onClick={() => copy(mainCode.code)}
          >
            <Icon class={`size-4 shrink-0 ${
              copied ? 'text-success' : failed ? 'text-error' : ''
            }`}>
              {copied
                ? <IconCheck />
                : failed
                  ? <IconX />
                  : <IconClipboard />}
            </Icon>

            <span class='font-mono truncate'>
              {mainCode.code}
            </span>
          </button>
        )}
      </div>
    </header>
  )
}
