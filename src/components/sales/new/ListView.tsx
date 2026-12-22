import { usePackageFeed } from '@/stores/packagesStore'
import { SaleScanner } from './SaleScanner'
import { MODALS } from '@/stores/modalStore'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconList, IconSearch } from '@/components/ui/Icons'
import { Keybinds } from '@/components/ui/Keybinds'
import { Pagination } from '@/components/ui/search/Pagination'
import { MobileListView } from '@/components/responsive/MobileListView'
import { useSaleList } from '@/hooks/sales/useSaleList'
import { SaleLines } from './list/SaleLines'
import { SaleCatalogSearch } from './list/SaleCatalogSearch'
import { CameraButton } from '@/components/ui/camera/CameraButton'

export type { ListedItem } from '@/types/sales/listedItemTypes'

export function ListView () {
  usePackageFeed()
  const controller = useSaleList()
  const { products, checkout, listedItems, page, setPage, searching, pagination, isMobile, whenToFocus, handleAddProduct } = controller

  if (isMobile) {
    return (
      <MobileListView
        listedItems={listedItems}
        onAddProduct={handleAddProduct}
      />
    )
  }
  
  return <>
    <Keybinds keys='Escape' onBind={() => (document.activeElement as HTMLElement | null)?.blur()} hidden />
    <section class='h-full w-full flex flex-col gap-2 flex-1 p-4'>
      <SaleLines listedItems={listedItems} hidden={page !== 1} />
      <SaleCatalogSearch controller={controller} />
      <div class='flex flex-wrap items-center gap-2'>
        <Button fill={page !== 1 ? 'ghost' : 'outline'} class={`${page !== 1 ? '' : 'current'} gap-3 [.current]:border-base-content/10 [.current]:bg-base-100`} onClick={() => setPage(1)}>
          <Icon class='size-5'>
            <IconList />
          </Icon>
          <strong class='font-semibold'>Listado de productos</strong>
          <Keybinds keys='F1' onBind={() => setPage(1)} when={whenToFocus} />
        </Button>

        <Button fill={page !== 2 ? 'ghost' : 'outline'} class={`${page !== 2 ? '' : 'current'} gap-3 [.current]:border-base-content/10 [.current]:bg-base-100`} onClick={() => setPage(2)}>
          <Icon class='size-4'>
            <IconSearch />
          </Icon>
          <strong class='font-semibold text-base-content/80'>Buscar</strong>
          <Keybinds keys='F2' onBind={() => setPage(2)} when={whenToFocus} />
        </Button>

        <CameraButton
          modal={MODALS.CAMERA_SALE}
          label='Cámara'
          class='btn-ghost'
          disabled={checkout}
        />

        { page === 2 && (
          <Pagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            pageSize={pagination.pageSize}
            start={pagination.start}
            end={pagination.end}
            total={pagination.total}
            onPageChange={pagination.changePage}
            onPageSizeChange={pagination.changePageSize}
            pending={pagination.pending}
            added={pagination.added}
            onApplyPending={pagination.applyPending}
            disabled={searching}
          />
        ) }
      </div>
    </section>
    <SaleScanner
      products={products}
      disabled={checkout}
      onSelect={handleAddProduct}
    />
  </>
}
