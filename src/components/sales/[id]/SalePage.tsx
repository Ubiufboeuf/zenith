import { LoadSale } from './LoadSale'
import { SaleView } from './SaleView'
import { DetailsPanel } from './DetailsPanel'

interface Props {
  id: string
}

export function SalePage ({ id }: Props) {
  return (
    <>
      <LoadSale id={id} />
      <SaleView />
      <DetailsPanel />
    </>
  )
}
