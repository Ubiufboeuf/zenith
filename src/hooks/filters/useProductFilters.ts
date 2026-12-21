import { useRef, useState } from 'preact/hooks'
import { closeModal, MODALS } from '@/stores/modalStore'
import { CURRENCIES } from '@/constants/currencyConstants'
import type { ProductFilters } from '@/types/filtersTypes'
import { getInitialPrice, type RangeDraft } from '@/lib/filters/productFilterDraft'
import { parsePrice, parseRange } from '@/lib/filters/parseProductFilters'
import type { ActiveAction } from '@/types/filterActionTypes'

const modalName = MODALS.FILTER_PRODUCTS

export interface ProductFiltersProps {
  categories: string[]
  brands: string[]
  onApply: (filters: ProductFilters) => Promise<boolean>
}

export function useProductFilters ({
  categories,
  brands,
  onApply
}: ProductFiltersProps) {
  const [activeAction, setActiveAction] = useState<ActiveAction>({
    type: 'none'
  })

  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')

  const [sale, setSale] = useState(getInitialPrice)
  const [cost, setCost] = useState(getInitialPrice)

  const [stock, setStock] = useState<RangeDraft>({
    min: '',
    max: ''
  })

  const [error, setError] = useState<string | null>(null)
  const isExecutingRef = useRef(false)

  function getFilters (): ProductFilters {
    return {
      categories: category
        ? categories.filter((value) => value.toLowerCase() === category)
        : undefined,

      brands: brand
        ? brands.filter((value) => value.toLowerCase() === brand)
        : undefined,

      salePrice: parsePrice(sale),
      costPrice: parsePrice(cost),

      saleCurrencies: sale.currencies.length === CURRENCIES.length
        ? undefined
        : sale.currencies,

      costCurrencies: cost.currencies.length === CURRENCIES.length
        ? undefined
        : cost.currencies,

      stock: parseRange(stock)
    }
  }

  function resetFilters () {
    setCategory('')
    setBrand('')
    setSale(getInitialPrice())
    setCost(getInitialPrice())
    setStock({ min: '', max: '' })
  }

  async function execute (clear = false) {
    if (isExecutingRef.current) return

    isExecutingRef.current = true
    setError(null)

    try {
      setActiveAction({
        type: clear ? 'clearing' : 'applying',
        state: 'loading'
      })

      const filters = clear ? {} : getFilters()
      const success = await onApply(filters)

      if (!success) {
        throw new Error('No se pudieron actualizar los productos')
      }

      if (clear) resetFilters()

      closeModal(modalName)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error inesperado'
      )
    } finally {
      setActiveAction({ type: 'none' })
      isExecutingRef.current = false
    }
  }


  return { modalName, activeAction, category, setCategory, brand, setBrand, sale, setSale, cost, setCost, stock, setStock, error, execute }
}
