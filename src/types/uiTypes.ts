import type { ComponentChildren, CSSProperties } from 'preact'

export interface UIProps {
  children?: ComponentChildren
  id?: string
  name?: string
  title?: string
  class?: string
  style?: CSSProperties
  disabled?: boolean
}

export type UIColors = 'neutral' | 'primary' | 'secondary' | 'accent' | 'info' | 'success' | 'warning' | 'error'
export type UISizes = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type UIFillMode = 'soft' | 'outline' | 'dash' | 'ghost' | 'link'
export type UIShapes = 'square' | 'circle'
export type UIWidths = 'wide' | 'block'
export type UISimpleStatus = 'success' | 'failure'
export type UIStatus = 'success' | 'error' | 'warning' | 'info'
export type UIDirection = 'left' | 'up' | 'down' | 'right'
