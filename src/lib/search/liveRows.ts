export interface IdentifiedRow { id: string }

export function reconcileLiveRows<T extends IdentifiedRow> (previous: readonly T[], incoming: T[], protect: boolean) {
  if (!protect) return { rows: incoming, pending: false, added: 0 }
  const current = new Map(incoming.map(row => [row.id, row]))
  const rows: T[] = []
  for (const row of previous) {
    const updated = current.get(row.id)
    if (updated) {
      rows.push(updated)
      current.delete(row.id)
    }
  }

  // Keep the user's ordering while browsing. Values are always current and
  // deleted/filtered rows disappear. Only insertions and reordering wait.
  const added = current.size
  const pending = added > 0 || rows.some((row, index) => row.id !== incoming[index]?.id)
  return { rows, pending, added }
}
