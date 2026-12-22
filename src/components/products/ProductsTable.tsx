 import { PackageStock } from '@/components/packages/PackageStock'
import { useLayoutEffect, useState } from 'preact/hooks'
import { MobileProductResults } from '../responsive/MobileProductResults'
import { useMobileStore } from '@/stores/mobileStore'
import { Icon } from '../ui/Icon'
import { IconPlus } from '../ui/Icons'
import type { TableColumn } from '@/types/ui/tableTypes'
import type { ProductWithCodes } from '@/types/products/productTypes'
import { formatCurrency } from '@/utils/currencies'
import { ProductCodes } from './ProductCodes'
import { PaginatedTable } from '../ui/table/PaginatedTable'
import { ProductThumbnail } from './ProductThumbnail'

const columns: TableColumn<ProductWithCodes>[] = [
  {
    key: 'product',
    header: 'Producto',
    width: 'minmax(240px, 0.25fr)',
    render: ({ id, title, subtitle, coverImageId }) => (
      <div class='flex items-center gap-3 min-w-0 w-full'>
        <ProductThumbnail productId={id} imageId={coverImageId} />
        <div class='flex flex-col items-start min-w-0 flex-1'>
          <a href={`/products/${id}`} class='link link-hover font-semibold line-clamp-2 wrap-anywhere text-base-content'>{title}</a>
          <span class='text-xs text-base-content/50 line-clamp-2 wrap-anywhere'>{subtitle}</span>
        </div>
      </div>
    )
  },
  {
    key: 'category',
    header: 'Categoría',
    width: 'minmax(120px, 0.125fr)',
    render: ({ category }) => <span title={category} class='w-full line-clamp-1 text-ellipsis'>{category}</span>
  },
  {
    key: 'brand',
    header: 'Marca',
    width: 'minmax(120px, 0.125fr)',
    render: ({ brand }) => <span title={brand} class='w-full line-clamp-1 text-ellipsis'>{brand}</span>
  },
  {
    key: 'code',
    header: 'Códigos',
    align: 'center',
    width: 'minmax(170px, 0.177fr)',
    render: ({ codes }) => <ProductCodes codes={codes} />
  },
  {
    key: 'cost',
    header: 'Costo',
    width: 'minmax(144px, 0.150fr)',
    align: 'end',
    render: ({ costCurrency, costPrice }) => (
      <span>
        {formatCurrency(costPrice, costCurrency)}
      </span>
    )
  },
  {
    key: 'sale',
    header: 'Venta',
    width: 'minmax(144px, 0.150fr)',
    align: 'end',
    render ({ saleCurrency, salePrice }) {
      return (
        <strong>
          {formatCurrency(salePrice, saleCurrency)}
        </strong>
      )
    }
  },
  {
    key: 'stock',
    header: 'Stock',
    width: 'minmax(96px, 0.1fr)',
    align: 'center',
    render: ({ stock, id }) => <span class='badge badge-soft'><PackageStock id={id} stock={stock} /></span>
  }
]

// Interfaz temporal hasta implementar una store en vez de pasar por parámetros
interface Props {
  onAdd?: (code: string, productId: string) => void
  disabled?: boolean
  products: ProductWithCodes[]
  query: string
  resetKey?: string
  results: ProductWithCodes[] | null
  loading: boolean
  searching: boolean
}

function codeOf ({ codes }: ProductWithCodes) {
  return codes.find(entry => entry?.isMain)?.code || codes.find(entry => entry?.code)?.code
}

export function ProductsTable ({ products, results, query, loading, searching, onAdd, disabled, resetKey }: Props) {
  const mobile = useMobileStore(state => state.isMobile)
  // El HTML inicial incluye la tabla incluso si la isla de detección ya se hidrató.
  const [hydrated, setHydrated] = useState(false)
  useLayoutEffect(() => { setHydrated(true) }, [])

  function add (product: ProductWithCodes) {
    const code = codeOf(product)
    if (code && !disabled) onAdd?.(code, product.id)
  }

  if (hydrated && mobile) return <MobileProductResults
    products={results ?? products} query={query} resetKey={resetKey} loading={loading} searching={searching}
    onAddProduct={onAdd ? add : undefined} disabled={disabled} requireCode
  />

  const action: TableColumn<ProductWithCodes> = {
    key: 'add', header: '', width: '48px', class: 'px-2!', align: 'center',
    render: product => <button type='button' class='btn btn-square btn-sm btn-ghost text-primary'
      aria-label={'Agregar ' + product.title} title={codeOf(product) ? 'Agregar a la venta' : 'Sin código'}
      disabled={disabled || !codeOf(product)} onClick={() => add(product)}>
      <Icon class='size-5'><IconPlus /></Icon>
    </button>
  }

  return (
    <PaginatedTable
      id='products-table'
      columns={onAdd ? [action, ...columns] : columns}
      data={results ?? products}
      loading={loading}
      searching={searching}
      resetKey={resetKey ?? query}
    />
  )
}
