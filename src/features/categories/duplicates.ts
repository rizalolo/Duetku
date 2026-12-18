import type { Budget, Category, Transaction } from '../../types'

/** Dianggap dobel kalau tipe sama dan nama sama (abaikan huruf besar/kecil & spasi berlebih). */
export function duplicateKey(c: Pick<Category, 'type' | 'name'>): string {
  return `${c.type}|${c.name.trim().replace(/\s+/g, ' ').toLowerCase()}`
}

export interface DuplicateGroup {
  keeper: Category // yang paling lama dibuat (aslinya)
  extras: Category[]
}

export function findDuplicateGroups(categories: Category[]): DuplicateGroup[] {
  const byKey = new Map<string, Category[]>()
  for (const c of categories) {
    const key = duplicateKey(c)
    byKey.set(key, [...(byKey.get(key) ?? []), c])
  }
  return Array.from(byKey.values())
    .filter((list) => list.length > 1)
    .map((list) => {
      const [keeper, ...extras] = [...list].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
      return { keeper, extras }
    })
}

/** Hitung apa saja yang harus dipindah ke kategori asli sebelum duplikatnya dihapus. */
export function planMerge(categories: Category[], transactions: Transaction[], budgets: Budget[]) {
  const remap = new Map<string, string>()
  for (const { keeper, extras } of findDuplicateGroups(categories)) {
    for (const e of extras) remap.set(e.id, keeper.id)
  }

  const transactionUpdates = transactions
    .filter((t) => remap.has(t.categoryId))
    .map((t) => ({ id: t.id, categoryId: remap.get(t.categoryId)! }))

  const budgetUpdates = budgets
    .filter((b) => b.categoryIds.some((id) => remap.has(id)))
    .map((b) => ({ id: b.id, categoryIds: Array.from(new Set(b.categoryIds.map((id) => remap.get(id) ?? id))) }))

  return { transactionUpdates, budgetUpdates, categoryDeletes: Array.from(remap.keys()) }
}
