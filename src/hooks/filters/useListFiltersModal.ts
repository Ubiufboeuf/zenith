import { useRef, useState } from 'preact/hooks'
import type { ListFilters } from '@/types/filtersTypes'
import { closeModal } from '@/stores/modalStore'
import type { TargetedSubmitEvent } from 'preact'
import { readProductFilters, readSalesFilters } from '@/lib/filters/readListFilters'

export interface ListFiltersModalProps {
  resource: 'products' | 'sales'
  onApply: (filters: ListFilters) => Promise<boolean>
  categories?: string[]
  brands?: string[]
}

export function useListFiltersModal ({ resource, onApply, categories = [], brands = [] }: ListFiltersModalProps) {
  const modalName = `filter-${resource}`
  const formRef = useRef<HTMLFormElement>(null)

  const [action, setAction] = useState<'applying' | 'clearing' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')

  const executing = useRef(false)

  async function execute (clear = false) {
    if (executing.current || !formRef.current) return

    executing.current = true
    setAction(clear ? 'clearing' : 'applying')
    setError(null)

    try {
      const data = new FormData(formRef.current)

      const filters = clear
        ? {}
        : resource === 'products'
          ? {
              ...readProductFilters(data),
              categories: category
                ? categories.filter((value) => value.toLowerCase() === category)
                : undefined,
              brands: brand
                ? brands.filter((value) => value.toLowerCase() === brand)
                : undefined
            }
          : readSalesFilters(data)

      const success = await onApply(filters)

      if (!success) {
        throw new Error('No se pudieron actualizar los resultados')
      }

      if (clear) {
        formRef.current.reset()
        setCategory('')
        setBrand('')
      }

      closeModal(modalName)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado')
    } finally {
      executing.current = false
      setAction(null)
    }
  }

  function submit (event: TargetedSubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void execute()
  }


  return { modalName, formRef, action, error, category, brand, setCategory, setBrand, execute, submit }
}
