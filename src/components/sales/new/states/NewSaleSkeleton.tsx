import { Table } from '@/components/ui/table/Table'
import type { TableColumn } from '@/types/ui/tableTypes'

interface SkeletonRow {
  id: number
}

const rows = Array.from({ length: 5 }, (_, id) => ({ id }))

function Placeholder ({ class: className = '' }: { class?: string }) {
  return <div class={`skeleton motion-reduce:animate-none ${className}`} />
}

const columns: TableColumn<SkeletonRow>[] = [
  { key: 'delete', header: '', width: '64px', align: 'center', class: 'p-0!', render: () => <Placeholder class='size-7' /> },
  {
    key: 'product', header: 'Producto', width: 'minmax(240px, 1fr)', class: 'pl-0!', headerClass: 'pl-0!', render: () => (
      <div class='flex flex-col gap-1.5'>
        <Placeholder class='h-4 w-3/4 max-w-60' />
        <Placeholder class='h-3 w-1/2 max-w-40' />
      </div>
    )
  },
  { key: 'count', header: 'Cantidad', width: '96px', render: () => <Placeholder class='h-6 w-20' /> },
  { key: 'salePrice', header: 'Precio unitario', width: 'max-content', render: () => <Placeholder class='h-6 w-24' /> },
  { key: 'iva', header: 'IVA', width: 'min-content', render: () => <Placeholder class='h-6 w-14' /> },
  { key: 'discount', header: 'Descuento', width: '96px', render: () => <Placeholder class='h-6 w-20' /> },
  { key: 'price', header: 'Importe', width: 'minmax(auto,200px)', render: () => <Placeholder class='h-4 w-20' /> },
  { key: 'checkbox', header: '', width: '64px', align: 'center', class: 'p-0!', render: () => <Placeholder class='size-5' /> }
]

function SectionTitle ({ children }: { children: string }) {
  return (
    <div class='flex items-center gap-2'>
      <div class='w-4 h-px bg-base-content/20' />
      <strong class='w-fit text-sm font-semibold text-base-content/60'>{children}</strong>
      <div class='flex-1 h-px bg-base-content/20' />
    </div>
  )
}

function MobileNewSaleSkeleton () {
  return (
    <section class='w-full h-full min-h-0 flex-col gap-2 hidden [@media(pointer:coarse)_and_(hover:none)]:flex' aria-hidden='true'>
      <div class='px-2 flex items-center gap-2'>
        <Placeholder class='h-10 flex-1' />
        <Placeholder class='size-10 shrink-0' />
      </div>

      <div class='flex-1 min-h-0 overflow-hidden px-2 pt-2'>
        <div class='flex flex-col gap-2'>
          { rows.map(({ id }) => (
            <article
              key={id}
              class='card w-full p-3 gap-2 border border-base-content/20 bg-base-100'
            >
              <div class='flex items-center justify-between gap-2'>
                <Placeholder class='h-5 w-3/4' />
                <Placeholder class='size-8 shrink-0' />
              </div>

              <div class='flex items-center justify-between gap-2'>
                <Placeholder class='h-8 w-4/10' />
                <Placeholder class='h-5 w-24' />
              </div>
            </article>
          )) }
        </div>
      </div>

      <footer class='w-full shrink-0 flex flex-col gap-4 p-4 px-2 border-t border-base-content/20'>
        <div class='flex items-center justify-between gap-2 px-2'>
          <Placeholder class='h-5 w-36' />
          <Placeholder class='h-7 w-24' />
        </div>

        <div class='flex items-center gap-2'>
          <Placeholder class='h-10 w-24' />
          <Placeholder class='h-10 flex-1' />
        </div>
      </footer>
    </section>
  )
}

export function NewSaleSkeleton () {
  return (
    <div class='contents' role='status' aria-label='Recuperando venta' aria-busy='true'>
      <MobileNewSaleSkeleton />
      
      <div class='contents mobile:hidden'>
        <section class='h-full w-full flex flex-col gap-2 flex-1 p-4 min-w-0' aria-hidden='true'>
          <div class='relative h-full min-h-0'>
            <Table
              id='new-sale-skeleton'
              data={rows}
              columns={columns}
              class='h-full w-full text-sm rounded-lg *:rounded-lg [&_.cell]:p-2 overflow-hidden border border-base-content/20 bg-base-100'
              stickyHeader
            />
          </div>
          <div class='flex items-center gap-2 shrink-0'>
            <Placeholder class='h-10 w-52' />
            <Placeholder class='h-10 w-28' />
          </div>
        </section>
        <section class='relative w-76 min-w-76 h-full overflow-auto scrollbar-gutter-stable border-l border-base-content/20 bg-base-100' aria-hidden='true'>
          <div class='w-full h-full min-h-fit flex flex-col gap-6 p-4 pb-2'>
            <div class='flex flex-col gap-2'>
              <Placeholder class='h-8 w-full' />
              <div class='flex gap-2'>
                <Placeholder class='h-10 flex-1' />
                <Placeholder class='h-10 w-32' />
              </div>
              <div class='flex flex-col gap-1'>
                <span class='text-xs font-semibold text-base-content/60'>Creación</span>
                <Placeholder class='h-8 w-full' />
              </div>
            </div>
            <div class='flex flex-col gap-2'>
              <SectionTitle>Detalles de la venta</SectionTitle>
              <div class='flex flex-col gap-4'>
                <Placeholder class='h-8 w-full' />
                <div class='flex flex-col gap-1'>
                  <div class='flex items-center justify-between gap-3'>
                    <span class='text-sm font-semibold text-base-content/60'>Cliente</span>
                    <Placeholder class='h-4 w-32' />
                  </div>
                  <Placeholder class='h-10 w-full' />
                </div>
                <Placeholder class='h-20 w-full' />
              </div>
            </div>
            <div class='flex flex-col gap-2'>
              <SectionTitle>Resumen</SectionTitle>
              <div class='flex gap-2 pb-2'>
                <Placeholder class='h-8 flex-1' />
                <Placeholder class='h-8 w-16' />
              </div>
              { ['Subtotal', 'Descuentos', 'Neto gravado', 'Neto exento', 'IVA'].map((label) => (
                <div key={label} class='flex items-center justify-between text-sm text-base-content/70'>
                  <span>{label}</span>
                  <Placeholder class='h-4 w-20' />
                </div>
              )) }
              <div class='flex items-center justify-between text-sm text-base-content/70'>
                <strong class='pt-1'>Total</strong>
                <Placeholder class='h-7 w-28' />
              </div>
            </div>
          </div>
          <div class='sticky bottom-0 w-full p-4 bg-base-100 border-t border-base-content/20'>
            <Placeholder class='h-10 w-full' />
          </div>
        </section>
      </div>
    </div>
  )
}
