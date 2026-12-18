import { transactionGroup, reportGroup } from './finance.ts'
import type { Category, Transaction, TransactionType } from '../types'
import { monthRange } from './period.ts'
import { daysInMonth } from './format.ts'

export interface CategoryTotal {
  categoryId: string
  name: string
  icon: string
  color: string
  total: number
  count: number
  percentage: number // 0-100 dari total tipe tsb
}

export function filterByMonth(transactions: Transaction[], key: string): Transaction[] {
  const [start, end] = monthRange(key)
  return transactions.filter((t) => t.date >= start && t.date < end)
}

export function sumByType(transactions: Transaction[], type: TransactionType): number {
  return transactions.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0)
}

export function totalsByCategory(
  transactions: Transaction[],
  categoryMap: Map<string, Category>,
  type: TransactionType
): CategoryTotal[] {
  const rows = new Map<string, CategoryTotal>()
  let grand = 0
  for (const t of transactions) {
    if (t.type !== type) continue
    grand += t.amount
    const cat = categoryMap.get(t.categoryId)
    const row = rows.get(t.categoryId) ?? {
      categoryId: t.categoryId,
      name: cat?.name ?? 'Tanpa kategori',
      icon: cat?.icon ?? '❔',
      color: cat?.color ?? '#8b90a0',
      total: 0,
      count: 0,
      percentage: 0,
    }
    row.total += t.amount
    row.count += 1
    rows.set(t.categoryId, row)
  }
  return Array.from(rows.values())
    .map((r) => ({ ...r, percentage: grand > 0 ? (r.total / grand) * 100 : 0 }))
    .sort((a, b) => b.total - a.total)
}

export function expenseSplit(transactions: Transaction[], categoryMap: Map<string, Category>) {
  const split = { needs: 0, wants: 0, social: 0, installments: 0, other: 0, total: 0 }
  for (const t of transactions) {
    if (reportGroup(t, categoryMap) !== 'expense') continue
    const group = transactionGroup(t, categoryMap)
    if (t.asExpense) split.installments += t.amount
    else if (group === 'needs' || group === 'wants' || group === 'social') split[group] += t.amount
    else split.other += t.amount
    split.total += t.amount
  }
  return split
}

/** Persentase perubahan; null kalau pembanding 0 (tidak bisa dihitung). */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

export interface DailyFlow {
  day: number // tanggal 1..31
  income: number
  expense: number
  net: number // income - expense (arus kas bersih hari itu)
  items: Transaction[] // semua transaksi hari itu (pemasukan & pengeluaran), nominal terbesar dulu
}

/** Arus kas per hari untuk satu bulan. `monthTx` harus sudah difilter ke bulan `key`. Hari tanpa transaksi tetap ada (semua 0). */
export function dailyFlowSeries(monthTx: Transaction[], key: string): DailyFlow[] {
  const days: DailyFlow[] = Array.from({ length: daysInMonth(key) }, (_, i) => ({
    day: i + 1,
    income: 0,
    expense: 0,
    net: 0,
    items: [],
  }))
  for (const t of monthTx) {
    const row = days[new Date(t.date).getDate() - 1]
    if (!row) continue
    if (t.type === 'income') row.income += t.amount
    else row.expense += t.amount
    row.items.push(t)
  }
  days.forEach((d) => {
    d.net = d.income - d.expense
    d.items.sort((a, b) => b.amount - a.amount)
  })
  return days
}
