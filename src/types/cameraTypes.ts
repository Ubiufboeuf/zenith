import type { ComponentChildren } from 'preact'
import type { LensOptions } from '@/types/lensTypes'

export type CameraMode = 'scanner' | 'lens'

export type CameraStatus = 'loading' | 'scanning' | 'detected' | 'error'

export interface CameraProps {
  onScan: (code: string) => void
  onClose: () => void
  feedback?: string
  continuous?: boolean
  blocked?: boolean
  lens?: LensOptions
  children?: ComponentChildren
}
