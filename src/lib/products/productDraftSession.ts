const STORAGE_KEY = 'zenith:products:activeDraftId'

type SessionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function getSessionDraftId (storage: SessionStorage = sessionStorage): string | null {
  return storage.getItem(STORAGE_KEY)
}

export function setSessionDraftId (id: string, storage: SessionStorage = sessionStorage): void {
  storage.setItem(STORAGE_KEY, id)
}

export function clearSessionDraftId (id: string, storage: SessionStorage = sessionStorage): void {
  if (getSessionDraftId(storage) !== id) return

  storage.removeItem(STORAGE_KEY)
}
