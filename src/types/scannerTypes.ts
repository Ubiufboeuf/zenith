import type { ComponentChildren } from 'preact'
import type { LensOptions } from '@/types/lensTypes'

export interface BarcodeScannerProps {
  onScan: (code: string) => void
  onClose: () => void
  feedback?: string
  continuous?: boolean
  blocked?: boolean
  lens?: LensOptions
  children?: ComponentChildren
}

export type ScannerStatus = 'loading' | 'scanning' | 'detected' | 'error'
