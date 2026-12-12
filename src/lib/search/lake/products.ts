import { createLake } from '@mangufaf/lake'
import type { ProductWithCodes } from '@/types/products/productTypes'

export function createProductSearch (products: ProductWithCodes[]) {
  const productsById = new Map(products.map((product) => [product.id, product]))

  const documents = products.map((product) => ({
    id: product.id,
    title: product.title,
    subtitle: product.subtitle,
    brand: product.brand,
    provider: product.provider,
    category: product.category,
    mainCode: product.codes.find((code) => code?.isMain)?.code ?? '',
    secondaryCodes: product.codes.flatMap((code) => code && !code.isMain ? [code.code] : []).join(' ')
  }))

  const lake = createLake({
    indexed: [{ origin: 'products', items: documents }],
    fields: ['id', 'title', 'subtitle', 'brand', 'provider', 'category', 'mainCode', 'secondaryCodes'],
    weights: {
      id: 15,
      title: 10,
      subtitle: 3,
      brand: 7,
      provider: 2,
      category: 4,
      mainCode: 20,
      secondaryCodes: 12
    }
  })

  return async (query: string): Promise<ProductWithCodes[]> => {
    const normalizedQuery = query.trim().toLowerCase()

    if (!normalizedQuery) return products

    if (!lake) return []

    const results = await lake.query(normalizedQuery)

    console.table(results.map(({ item, score }) => ({
      title: item.title,
      brand: item.brand,
      category: item.category,
      score
    })))

    return results.flatMap(({ item }) => {
      const product = productsById.get(item.id)
      return product ? [product] : []
    })
  }
}
