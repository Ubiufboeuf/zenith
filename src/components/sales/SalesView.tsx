import { useMemo, useState } from 'preact/hooks'
import { SalesTable } from './SalesTable'
import { structureSaleByApiSale } from '@/lib/api'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { ListFiltersModal } from '../ui/modal/ListFiltersModal'
import { lakeSearch } from '@/lib/search/lake/sales'
import { MODALS } from '@/stores/modalStore'

export function SalesView () {
  const [searchQuery, setSearchQuery] = useState('')

  const {
    items: sales,
    loading,
    error,
    load
  } = useFilteredList('sales', structureSaleByApiSale)

  const sortedSales = useMemo(() => {
    return [...sales].sort((a, b) => {
      return Date.parse(a.createdAt) - Date.parse(b.createdAt)
    })
  }, [sales])

  const results = useMemo(() => {
    return searchQuery.trim()
      ? lakeSearch(sortedSales, searchQuery)
      : null
  }, [sortedSales, searchQuery])

  return (
    <>
      <SearchSection
        id='search-sales'
        placeholder='Busca por comprobante, tipo de venta, cliente...'
        onSearch={setSearchQuery}
        filterModal={MODALS.FILTER_SALES}
      />

      { error && <span class='text-sm text-error'>{error}</span> }

      <SalesTable
        sales={sortedSales}
        query={searchQuery}
        results={results}
        loading={loading}
      />

      <ListFiltersModal
        resource='sales'
        onApply={load}
      />
    </>
  )
}
