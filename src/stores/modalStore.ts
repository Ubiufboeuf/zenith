import { waterfall } from '@/models/emitter'

export const MODALS = {
  SETTINGS: 'settings',
  FILTER_PRODUCTS: 'filter-products',
  FILTER_SALES: 'filter-sales',
  CAMERA_PRODUCTS: 'camera-products',
  CAMERA_SALE: 'camera-sale',
  CAMERA_PRODUCT_CREATION: 'camera-product-creation',
  CAMERA_LINK: 'camera-link',
  CAMERA_LINK_INVITATION: 'camera-link-invitation',
  CAMERA_LINK_PRODUCTS: 'camera-link-products',
  CAMERA_LINK_SALE: 'camera-link-sale'
} as const

const modals = new Map<string, HTMLDialogElement>()

export function closeAllModals () {
  for (const [, modal] of modals) {
    modal.close()
  }
}

function getModal (name: string) {
  if (typeof document === 'undefined') return

  const modal = document.querySelector(`#${name}-modal`)
  if (!(modal instanceof HTMLDialogElement)) return
  
  modals.set(name, modal)
  return modal
}

export function openModal (name: string) {
  const modal = getModal(name)
  modal?.showModal()
  waterfall.emit('open-modal', name)
  waterfall.emit(`open-modal:${name}`)
}

export function closeModal (name: string) {
  const modal = getModal(name)
  modal?.close()
  waterfall.emit('close-modal', name)
  waterfall.emit(`close-modal:${name}`)
}
