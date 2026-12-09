import { beforeEach, describe, expect, test } from 'bun:test'
import { getSessionDraftId, setSessionDraftId, clearSessionDraftId } from '@/lib/sales/saleDraftSession'
import { useNewSaleStore } from '@/stores/newSaleStore'

function createSessionStorage () {
  const data = new Map<string, string>()

  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    }
  }
}

describe('Identidad de sesión de ventas', () => {
  test('Devuelve null cuando no existe una venta activa', () => {
    const storage = createSessionStorage()

    expect(getSessionDraftId(storage)).toBeNull()
  })

  test('Permite almacenar y recuperar el identificador', () => {
    const storage = createSessionStorage()
    const draftId = crypto.randomUUID()

    setSessionDraftId(draftId, storage)

    expect(getSessionDraftId(storage)).toBe(draftId)
  })

  test('Permite cambiar el borrador activo', () => {
    const storage = createSessionStorage()
    const first = crypto.randomUUID()
    const second = crypto.randomUUID()

    setSessionDraftId(first, storage)
    setSessionDraftId(second, storage)

    expect(getSessionDraftId(storage)).toBe(second)
  })

  test('Permite limpiar el identificador activo', () => {
    const storage = createSessionStorage()
    const draftId = crypto.randomUUID()

    setSessionDraftId(draftId, storage)
    clearSessionDraftId(draftId, storage)

    expect(getSessionDraftId(storage)).toBeNull()
  })

  test('No elimina el identificador de otro borrador', () => {
    const storage = createSessionStorage()
    const draftId = crypto.randomUUID()

    setSessionDraftId(draftId, storage)
    clearSessionDraftId(crypto.randomUUID(), storage)

    expect(getSessionDraftId(storage)).toBe(draftId)
  })

  test('Mantiene independientes dos almacenamientos de sesión', () => {
    const firstStorage = createSessionStorage()
    const secondStorage = createSessionStorage()

    const first = crypto.randomUUID()
    const second = crypto.randomUUID()

    setSessionDraftId(first, firstStorage)
    setSessionDraftId(second, secondStorage)

    expect(getSessionDraftId(firstStorage)).toBe(first)
    expect(getSessionDraftId(secondStorage)).toBe(second)
  })
})

describe('Identidad de la venta en el store', () => {
  beforeEach(() => {
    useNewSaleStore.setState(
      useNewSaleStore.getInitialState(),
      true
    )
  })

  test('Inicialmente no existe un identificador', () => {
    expect(useNewSaleStore.getState().draftId).toBeNull()
  })

  test('Genera y conserva un identificador', () => {
    const { ensureDraftId } = useNewSaleStore.getState()

    const first = ensureDraftId()
    const second = ensureDraftId()

    expect(first).not.toBe('')
    expect(first).toBe(second)
    expect(useNewSaleStore.getState().draftId).toBe(first)
  })

  test('Conserva un identificador recuperado', () => {
    const { setDraftId, ensureDraftId } =
      useNewSaleStore.getState()

    const draftId = crypto.randomUUID()

    setDraftId(draftId)

    expect(ensureDraftId()).toBe(draftId)
  })

  test('Genera una nueva identidad después de limpiar la anterior', () => {
    const { setDraftId, ensureDraftId } =
      useNewSaleStore.getState()

    const first = ensureDraftId()

    setDraftId(null)

    const second = ensureDraftId()

    expect(second).not.toBe(first)
  })
})
