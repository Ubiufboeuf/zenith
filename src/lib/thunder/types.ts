import type { CommandExample, LineField } from './commands'
import type { ProductWithCodes } from '../../types/products/productTypes'

export interface NavigationResult {
  kind: 'navigation'
  id: string
  title: string
  description: string
  href: string
}

export interface ProductResult {
  kind: 'product'
  id: string
  product: ProductWithCodes
}

export interface CalculationResult {
  kind: 'calculation'
  id: string
  expression: string
  value: string
}

export interface PriceFormulaResult {
  kind: 'price-formula'
  id: string
  expression: string
}

export interface LineFormulaResult {
  kind: 'line-formula'
  id: string
  field: LineField
  expression: string
}

export interface CommandExampleResult extends CommandExample {
  kind: 'command-example'
}

export type ThunderResult = NavigationResult | ProductResult | CalculationResult | PriceFormulaResult | LineFormulaResult | CommandExampleResult
export type ThunderSource = 'navigation' | 'products' | 'calculation' | 'price-formula' | 'line-formula' | 'commands'

export interface ThunderSection {
  source: ThunderSource
  status: 'loading' | 'ready' | 'error'
  results: ThunderResult[]
  message?: string
}

export interface ThunderDependencies {
  calculate: (expression: string, variables?: Record<string, number>) => string
  searchNavigation: (query: string) => Promise<NavigationResult[]>
  searchProducts: (query: string, signal: AbortSignal) => Promise<ProductResult[]>
  remoteDelay?: number
  inSale?: boolean
}
