import type { ProductCode, ProductDetailsSectionProps } from '@/types/products/productTypes'
import { useClipboard } from '@/hooks/useClipboard'
import { Icon } from '@/components/ui/Icon'
import { IconStar, IconClipboard, IconCheck, IconX } from '@/components/ui/Icons'

const CODE_TYPES: Record<string, string> = {
  MAIN: 'Principal',
  BARCODE_INTERNAL: 'Código interno',
  BARCODE_PROVIDER: 'Código de proveedor',
  QR_INTERNAL: 'QR interno'
}

function ProductCodeRow ({ code }: { code: ProductCode }) {
  const { copy, copied, failed } = useClipboard()

  const label = code.isMain
    ? 'Principal'
    : CODE_TYPES[code.type] ?? code.type

  return (
    <div class='flex items-center justify-between gap-3 py-3 min-w-0'>
      <button
        type='button'
        class='group flex items-center gap-3 text-left min-w-0 cursor-pointer text-base-content/80 shr:text-base-content transition-colors'
        title='Copiar código'
        onClick={() => copy(code.code)}
      >
        <Icon class={`size-4 shrink-0 transition-opacity ${
          copied
            ? 'text-success'
            : failed
              ? 'text-error'
              : 'text-base-content opacity-50 group-shr:opacity-100'
        }`}>
          {copied
            ? <IconCheck />
            : failed
              ? <IconX />
              : code.isMain
                ? <IconStar />
                : <IconClipboard />}
        </Icon>

        <span class='font-mono text-sm wrap-anywhere'>
          {code.code}
        </span>
      </button>

      <span class='text-xs text-base-content/50 text-right shrink-0 max-w-1/2'>
        {copied ? 'Copiado' : failed ? 'Error al copiar' : label}
      </span>
    </div>
  )
}

export function ProductCodeList ({ product }: ProductDetailsSectionProps) {
  const codes = product?.codes
    .filter((code) => code !== undefined)
    .sort((a, b) => Number(b.isMain) - Number(a.isMain)) ?? []

  return (
    <section class='flex flex-col rounded-2xl bg-base-100 border border-base-content/10'>
      <header class='flex items-center gap-2 px-4 sm:px-6 pt-5 pb-2'>
        <h2 class='font-semibold'>
          Códigos
        </h2>

        {product && (
          <span class='text-xs text-base-content/50 tabular-nums'>
            {codes.length}
          </span>
        )}
      </header>

      {!product ? (
        <div class='flex flex-col gap-5 px-4 sm:px-6 pt-3 pb-6'>
          <div class='skeleton h-5 w-32' />
          <div class='skeleton h-5 w-40' />
        </div>
      ) : codes.length > 0 ? (
        <div class='flex flex-col px-4 sm:px-6 pb-3 divide-y divide-base-content/10'>
          {codes.map((code) => (
            <ProductCodeRow key={code.id} code={code} />
          ))}
        </div>
      ) : (
        <p class='px-4 sm:px-6 py-4 text-sm text-base-content/50'>
          Sin códigos registrados
        </p>
      )}
    </section>
  )
}
