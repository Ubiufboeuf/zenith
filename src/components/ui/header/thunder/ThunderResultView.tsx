import { Icon } from '@/components/ui/Icon'
import { IconArrowLeft, IconCart, IconClipboard, IconDashboard, IconMath, IconPackage, IconPlus, IconTag } from '@/components/ui/Icons'
import { formatCurrency } from '@/utils/currencies'
import type { ThunderResult } from '@/lib/thunder/types'

interface Props {
  result: ThunderResult
  inSale: boolean
  canAdd: boolean
}

export function ThunderResultView ({ result, inSale, canAdd }: Props) {
  if (result.kind === 'calculation') {
    return <>
      <Icon class='size-10 shrink-0 rounded-lg bg-base-300 p-2'><IconMath /></Icon>
      <div class='min-w-0 flex-1'>
        <span class='block text-xs text-base-content/60 break-all'>{result.expression} =</span>
        <strong class='block text-3xl font-semibold tabular-nums break-all'>{result.value}</strong>
        <span class='text-xs text-base-content/50'>Calculado con Zalk</span>
      </div>
      <Icon class='size-5 shrink-0 opacity-60'><IconClipboard /></Icon>
    </>
  }

  if (result.kind === 'command-example') {
    return <>
      <Icon class='size-9 shrink-0 rounded-lg bg-base-300 p-2'><IconMath /></Icon>
      <div class='min-w-0 flex-1'>
        <strong class='block text-sm font-semibold'>{result.title}</strong>
        <code class='block break-words text-xs text-base-content/60'>{result.query}</code>
      </div>
      <span class='text-xs text-base-content/50'>Probar</span>
    </>
  }

  if (result.kind === 'line-formula') {
    const discount = result.field === 'discount'
    return <>
      <Icon class='size-10 shrink-0 rounded-lg bg-base-300 p-2'><IconTag /></Icon>
      <div class='min-w-0 flex-1'>
        <strong class='block font-semibold'>{discount ? 'Actualizar descuentos individuales' : 'Actualizar cantidades'}</strong>
        <code class='mt-1 block break-all text-sm'>{discount ? 'descuento (%)' : 'cantidad'} = {result.expression}</code>
        <span class='text-xs text-base-content/60'>{inSale ? 'Revisar y seleccionar artículos cargados' : 'Disponible desde nueva venta'}</span>
      </div>
    </>
  }

  if (result.kind === 'price-formula') {
    return <>
      <Icon class='size-10 shrink-0 rounded-lg bg-base-300 p-2'><IconTag /></Icon>
      <div class='min-w-0 flex-1'>
        <strong class='block font-semibold'>Actualizar precios de la venta actual</strong>
        <code class='block mt-1 break-all text-sm'>venta = {result.expression}</code>
        <span class='text-xs text-base-content/60'>{inSale ? 'Revisar y seleccionar artículos cargados' : 'Disponible desde nueva venta'}</span>
      </div>
    </>
  }

  if (result.kind === 'product') {
    const { product } = result
    const code = product.codes.find((entry) => entry?.isMain)?.code

    return <>
      <Icon class='size-9 shrink-0 rounded-lg bg-base-300 p-2'><IconPackage /></Icon>
      <div class='min-w-0 flex-1'>
        <strong class='block text-sm font-semibold truncate'>{product.title}</strong>
        <span class='block text-xs text-base-content/60 truncate'>{[code, product.brand, product.category].filter(Boolean).join(' · ')}</span>
      </div>
      <div class='shrink-0 text-right'>
        <strong class='block text-sm font-semibold tabular-nums'>{formatCurrency(product.salePrice, product.saleCurrency)}</strong>
        <span class='text-xs text-base-content/60'>{canAdd ? 'Agregar a venta' : `Stock: ${product.stock}`}</span>
      </div>
      {canAdd && <Icon class='size-4 shrink-0'><IconPlus /></Icon>}
    </>
  }

  const NavigationIcon = result.href === '/products' ? IconPackage : result.href.startsWith('/sales') ? IconCart : IconDashboard

  return <>
    <Icon class='size-9 shrink-0 rounded-lg bg-base-300 p-2'><NavigationIcon /></Icon>
    <div class='min-w-0 flex-1'>
      <strong class='block text-sm font-semibold'>{result.title}</strong>
      <span class='block text-xs text-base-content/60'>{result.description}</span>
    </div>
    <span class='text-xs text-base-content/50'>{inSale ? 'Nueva pestaña' : 'Abrir'}</span>
    <Icon class='size-4 shrink-0 rotate-180 opacity-60'><IconArrowLeft /></Icon>
  </>
}
