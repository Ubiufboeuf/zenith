// El espacio de venta registra esta capacidad únicamente mientras está editable.
// Thunder no crea líneas ni modifica borradores por su cuenta.
let addProduct: ((id: string) => boolean) | undefined

export function registerSaleProductAction (action: (id: string) => boolean): () => void {
  addProduct = action
  return () => {
    if (addProduct === action) addProduct = undefined
  }
}

export function canAddSaleProduct (): boolean {
  return addProduct !== undefined
}

export function addSaleProduct (id: string): boolean {
  return addProduct?.(id) ?? false
}
