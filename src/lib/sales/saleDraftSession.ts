const STORAGE_KEY = 'zenith:sales:activeDraftId'

type SessionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function getSessionDraftId (storage: SessionStorage = sessionStorage): string | null {
  return storage.getItem(STORAGE_KEY)
}

export function setSessionDraftId (draftId: string, storage: SessionStorage = sessionStorage): void {
  storage.setItem(STORAGE_KEY, draftId)
}

export function clearSessionDraftId (draftId: string, storage: SessionStorage = sessionStorage): void {
  if (getSessionDraftId(storage) !== draftId) return

  storage.removeItem(STORAGE_KEY)
}
