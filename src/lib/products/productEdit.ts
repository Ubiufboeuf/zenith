import type { ProductWithCodes } from '@/types/products/productTypes'
import { CODE_TYPES, type ProductDraft, type ProductCreationPayload } from './productDraft'

function priceText (amount: number) {
  const value = BigInt(Math.abs(amount))
  return (amount < 0 ? '-' : '') + (value / 100n).toString() + '.' + (value % 100n).toString().padStart(2, '0')
}

export function productToDraft (product: ProductWithCodes): ProductDraft {
  const { id, title, subtitle, brand, provider, category, stock, costPrice, salePrice, costCurrency, saleCurrency } = product
  return {
    id, title, subtitle, brand, provider, category, stock: String(stock),
    costPrice: priceText(costPrice), salePrice: priceText(salePrice),
    costCurrency, saleCurrency, images: [],
    mainCode: product.codes.find(code => code?.isMain)?.code ?? '',
    codes: product.codes.flatMap(code => {
      if (!code || code.isMain) return []
      const type = CODE_TYPES.find(item => item.id === code.type)?.id
      return type ? [{ id: code.id, code: code.code, type }] : []
    })
  }
}

export function productSnapshot (product: ProductWithCodes): ProductCreationPayload {
  const { id, title, subtitle, brand, provider, category, stock, costPrice, salePrice, costCurrency, saleCurrency } = product
  return {
    id, title, subtitle, brand, provider, category, stock, costPrice, salePrice, costCurrency, saleCurrency,
    codes: product.codes.flatMap<ProductCreationPayload['codes'][number]>(code => {
      if (!code) return []
      if (code.isMain) return [{ code: code.code, type: 'MAIN' as const, isMain: true }]
      const type = CODE_TYPES.find(item => item.id === code.type)?.id
      return type ? [{ code: code.code, type, isMain: false }] : []
    })
  }
}
