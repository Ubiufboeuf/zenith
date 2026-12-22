import { ProductPackages } from '@/components/packages/ProductPackages'
import { useProduct } from '@/hooks/products/useProduct'
import { Icon } from '@/components/ui/Icon'
import { IconPackage } from '@/components/ui/Icons'
import { ProductHeader } from './ProductHeader'
import { ProductGallery } from './ProductGallery'
import { ProductCommercialInfo } from './ProductCommercialInfo'
import { ProductGeneralInfo } from './ProductGeneralInfo'
import { ProductCodeList } from './ProductCodeList'

interface Props {
  id: string
}

export function ProductDetails ({ id }: Props) {
  const { product, loading, missing, error, retry } = useProduct(id)

  if (error || missing) {
    return (
      <div class='flex flex-col flex-1 items-center justify-center gap-5 text-center py-24'>
        <div class='flex items-center justify-center size-24 rounded-full bg-base-100'>
          <Icon class='size-12 text-base-content opacity-30'>
            <IconPackage />
          </Icon>
        </div>

        <div class='flex flex-col gap-2'>
          <h1 class='text-xl font-semibold'>
            {missing
              ? 'Producto no encontrado'
              : 'No se pudo cargar el producto'}
          </h1>

          <p class='text-sm text-base-content/60'>
            {missing
              ? 'El producto solicitado no existe o ya no está disponible.'
              : 'Comprobá tu conexión e intentá nuevamente.'}
          </p>
        </div>

        {error && (
          <button
            type='button'
            class='btn btn-primary btn-sm'
            onClick={retry}
          >
            Reintentar
          </button>
        )}
      </div>
    )
  }

  return (
    <div class='flex flex-col gap-5 w-full max-w-6xl mx-auto pb-6'>
      <ProductHeader product={product} />

      <div class='grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-5 lg:gap-6'>
        <ProductGallery key={id} id={id} title={product?.title} />

        <div class='flex flex-col gap-5 min-w-0' aria-busy={loading}>
          <ProductCommercialInfo product={product} />
          {product && <ProductPackages key={id} id={id} stock={product.stock} />}
          <ProductGeneralInfo product={product} />
          <ProductCodeList product={product} />
        </div>
      </div>
    </div>
  )
}
