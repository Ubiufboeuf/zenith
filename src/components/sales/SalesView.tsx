import { useMemo, useState } from 'preact/hooks'
import { SalesTable } from './SalesTable'
import { structureSaleByApiSale } from '@/lib/api'
import { useFilteredList } from '@/hooks/useFilteredList'
import { SearchSection } from '../ui/search/toolbar/SearchSection'
import { ListFiltersModal } from '../ui/modal/ListFiltersModal'
import { createSaleSearch } from '@/lib/search/lake/sales'
import { useLakeSearch } from '@/hooks/useLakeSearch'
import { MODALS } from '@/stores/modalStore'
import { SalesContextMenu } from './SalesContextMenu'

export function SalesView () {
  const [searchQuery, setSearchQuery] = useState('')
  const [newestFirst, setNewestFirst] = useState(false)

  const {
    items: sales,
    filterKey,
    loading,
    error,
    load
  } = useFilteredList('sales', structureSaleByApiSale)

  const sortedSales = useMemo(() => {
    return [...sales].sort((a, b) => {
      const difference = Date.parse(a.createdAt) - Date.parse(b.createdAt)

      return (newestFirst ? -difference : difference) || a.id.localeCompare(b.id)
    })
  }, [sales, newestFirst])

  const { results, searching } = useLakeSearch(sortedSales, searchQuery, createSaleSearch)

  return (
    <>
      <SearchSection
        id='search-sales'
        placeholder='Busca por comprobante, tipo de venta, cliente...'
        value={searchQuery}
        onSearch={setSearchQuery}
        filterModal={MODALS.FILTER_SALES}
        options={
          <SalesContextMenu
            newestFirst={newestFirst}
            onNewestFirstChange={setNewestFirst}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
          />
        }
      />
      
      { error && <span class='text-sm text-error'>{error}</span> }

      <SalesTable
        sales={sortedSales}
        query={searchQuery}
        resetKey={JSON.stringify([searchQuery, newestFirst, filterKey])}
        results={results}
        loading={loading}
        searching={searching}
      />

      <ListFiltersModal
        resource='sales'
        onApply={load}
      />
    </>
  )
}
