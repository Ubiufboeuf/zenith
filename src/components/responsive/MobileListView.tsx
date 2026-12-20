import { LensButton } from '@/components/products/LensButton'
import { getAmountToDisplayFromDefaultCurrency } from '@/lib/currencies'
import { useMobileStore } from '@/stores/mobileStore'
import { useNewSaleStore } from '@/stores/newSaleStore'
import type { ListedItem } from '../sales/new/ListView'
import { ProductCard } from '../products/ProductCard'
import { Button } from '../ui/Button'
import { MobileProductSearch } from './MobileProductSearch'
import { Icon } from '../ui/Icon'
import { IconScan, IconSearch } from '../ui/Icons'
import { useState } from 'preact/hooks'
import { BarcodeScanner } from '../ui/BarcodeScanner'

interface Props {
  listedItems: ListedItem[]
  onAddProduct: (id: string) => boolean
}

export function MobileListView ({ listedItems, onAddProduct }: Props) {
  const newSalePanel = useMobileStore((state) => state.newSalePanel)
  const setNewSalePanel = useMobileStore((state) => state.setNewSalePanel)
  
  const products = useNewSaleStore(state => state.products)
  const checkout = useNewSaleStore(state => state.isCheckoutModalOpen)
  const total = useNewSaleStore((state) => state.total)
  const saleCurrency = useNewSaleStore((state) => state.currency)
  const openCheckoutModal = useNewSaleStore((state) => state.openCheckoutModal)

  const [scanning, setScanning] = useState(false)
  const [scanFeedback, setScanFeedback] = useState('')

  function handleScan (code: string) {
    const matches = products.filter((product) =>
      product.codes.some((entry) => entry?.code === code)
    )

    if (matches.length !== 1) {
      setScanFeedback(matches.length
        ? 'El código corresponde a más de un producto. Selecciónalo manualmente.'
        : 'No se encontró ningún producto con este código.')
      return
    }

    onAddProduct(matches[0].id)
    setScanning(false)
  }

  const displayTotal = getAmountToDisplayFromDefaultCurrency(total, saleCurrency, 2, 2)
  
  if (scanning && newSalePanel === 'products') {
    return (
      <BarcodeScanner
        onScan={handleScan}
        feedback={scanFeedback}
        onClose={() => setScanning(false)}
      />
    )
  }

  if (newSalePanel === 'search') {
    return <MobileProductSearch onAddProduct={onAddProduct} />
  }
  
  return (
    <section class='w-full h-full flex flex-col gap-2' hidden={newSalePanel !== 'products'}>
      <div class='px-2 flex items-center gap-2'>
        <button
          type='button'
          class='input flex-1 min-w-0 cursor-pointer text-left'
          onClick={() => setNewSalePanel('search')}
        >
          <Icon class='size-4 opacity-50'>
            <IconSearch />
          </Icon>

          <span class='flex-1 text-sm text-base-content/50 truncate'>
            Busca por código, nombre, marca...
          </span>
        </button>
        <LensButton products={products} onSelect={onAddProduct} disabled={checkout || newSalePanel !== 'products'} />
        <Button
          shape='square'
          fill='soft'
          class='shrink-0'
          title='Escanear código'
          onClick={() => {
            setScanFeedback('')
            setScanning(true)
          }}
        >
          <Icon class='size-5'><IconScan /></Icon>
        </Button>
      </div>
      <div class='w-full h-full overflow-y-auto px-2 pt-2'>
        <div class='h-full min-h-fit w-full flex flex-col gap-2'>
          { listedItems?.map((li) => {
            return (
              <ProductCard
                key={li.id}
                {...li}
              />
            )
          }) }
        </div>
      </div>
      <div class='w-full flex flex-col gap-4 p-4 px-2 border-t border-base-content/20'>
        <div class='w-full h-fit flex items-center justify-between gap-2 px-2'>
          <span class='text-base-content/70'>Total · {listedItems.length} artículo{listedItems.length === 1 ? '' : 's'}</span>
          <span class='text-xl text-primary font-semibold'>{displayTotal}</span>
        </div>
        <div class='w-full flex items-center gap-2'>
          <Button fill='soft' onClick={() => setNewSalePanel('details')}>Detalles</Button>
          <Button color='primary' class='flex-1' onClick={() => openCheckoutModal()}>Cobrar</Button>
        </div>
      </div>
    </section>
  )
}
