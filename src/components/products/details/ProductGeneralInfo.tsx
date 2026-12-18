import type { ProductDetailsSectionProps } from '@/types/products/productTypes'
import { useClipboard } from '@/hooks/useClipboard'
import { Icon } from '@/components/ui/Icon'
import { IconClipboard, IconCheck, IconX } from '@/components/ui/Icons'

export function ProductGeneralInfo ({ product }: ProductDetailsSectionProps) {
  const { copy, copied, failed } = useClipboard()

  const fields = [
    { label: 'Marca', value: product?.brand },
    { label: 'Categoría', value: product?.category },
    { label: 'Proveedor', value: product?.provider }
  ]

  return (
    <section class='flex flex-col rounded-2xl bg-base-100 border border-base-content/10'>
      <header class='px-4 sm:px-6 pt-5 pb-2'>
        <h2 class='font-semibold'>
          Información general
        </h2>
      </header>

      <dl class='flex flex-col px-4 sm:px-6 pb-3 divide-y divide-base-content/10'>
        {fields.map(({ label, value }) => (
          <div
            key={label}
            class='grid grid-cols-[minmax(6rem,1fr)_2fr] items-center gap-4 py-3.5'
          >
            <dt class='text-sm text-base-content/60'>
              {label}
            </dt>

            <dd class='text-sm font-medium text-right min-w-0 wrap-anywhere'>
              {!product ? (
                <div class='skeleton h-5 w-28 max-w-full ml-auto' />
              ) : value || (
                <span class='text-base-content/35'>—</span>
              )}
            </dd>
          </div>
        ))}

        <div class='flex items-center justify-between gap-4 py-3.5'>
          <dt class='text-sm text-base-content/60 shrink-0'>
            UUID
          </dt>

          <dd class='flex justify-end min-w-0'>
            {product ? (
              <button
                type='button'
                class='flex items-center justify-end gap-2 min-w-0 text-base-content/50 shr:text-base-content transition-colors cursor-pointer'
                title={`Copiar UUID: ${product.id}`}
                onClick={() => copy(product.id)}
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

                <span class='font-mono text-xs truncate'>
                  {product.id}
                </span>
              </button>
            ) : (
              <div class='skeleton h-4 w-64 max-w-full' />
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}
