export function looseUnits (stock: number, boxes: number, size: number) {
  return Number((stock - boxes * size).toFixed(10))
}

export function selectedPack (quantity: number, pack?: { count: number, size: number }) {
  if (!pack) return
  const count = Math.min(pack.count, Math.floor(quantity / pack.size))
  if (count > 0) return { size: pack.size, count }
}
