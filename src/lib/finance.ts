import type {
  Category,
  CategoryGroup,
  Debt,
  DebtKind,
  Transaction,
  TransactionType,
  Transfer,
  Wallet,
} from '../types'

export const groupLabel = {
  needs: 'Kebutuhan',
  wants: 'Keinginan',
  social: 'Sosial & Keluarga',
  savings: 'Tabungan & Investasi',
  debt: 'Utang',
  receivable: 'Piutang',
} as const

export const groups = Object.keys(groupLabel) as (keyof typeof groupLabel)[]
export const systemCategories = {
  'sys-debt': { name: 'Bayar Hutang', group: 'debt', type: 'expense', icon: '💸', color: '#fb7185' },
  'sys-receivable': { name: 'Terima Piutang', group: 'receivable', type: 'income', icon: '💰', color: '#34d399' },
  'sys-open-debt': { name: 'Terima Pinjaman', group: 'debt', type: 'income', icon: '🏦', color: '#38bdf8' },
  'sys-open-receivable': {
    name: 'Beri Pinjaman',
    group: 'receivable',
    type: 'expense',
    icon: '💵',
    color: '#a78bfa',
  },
} as const

export function categoryGroup(c: Category): CategoryGroup {
  if (Object.hasOwn(systemCategories, c.id)) return systemCategories[c.id as keyof typeof systemCategories].group
  if (c.group) return c.group
  // Kategori otomatis versi lama dibuat dengan ID acak dan group null.
  const name = c.name.trim().toLowerCase()
  if (c.type === 'expense' && /^bayar h?utang$/.test(name)) return 'debt'
  if (c.type === 'income' && name === 'terima piutang') return 'receivable'
  return null
}

export function transactionGroup(t: Transaction, categories: Map<string, Category>): CategoryGroup {
  if (t.debtKind) return t.debtKind
  if (t.source === 'debt') return t.type === 'expense' ? 'debt' : 'receivable'
  const cat = categories.get(t.categoryId)
  return cat ? categoryGroup(cat) : (t.groupAtEntry ?? null)
}

export type ReportGroup = TransactionType | 'savings' | DebtKind
export function reportGroup(t: Transaction, categories: Map<string, Category>): ReportGroup {
  if (t.asExpense && t.type === 'expense') return 'expense'
  const group = transactionGroup(t, categories)
  return group === 'savings' || group === 'debt' || group === 'receivable' ? group : t.type
}

export function summarize(transactions: Transaction[], categories: Map<string, Category>) {
  const regular: Transaction[] = []
  const separate = { savings: 0, borrowed: 0, repaid: 0, lent: 0, received: 0 }
  let income = 0
  let expense = 0
  for (const t of transactions) {
    const group = reportGroup(t, categories)
    if (group === 'savings') separate.savings += t.amount
    else if (group === 'debt') separate[t.type === 'income' ? 'borrowed' : 'repaid'] += t.amount
    else if (group === 'receivable') separate[t.type === 'expense' ? 'lent' : 'received'] += t.amount
    else {
      if (group === 'income') income += t.amount
      else expense += t.amount
      regular.push(t)
    }
  }
  return { regular, separate, income, expense }
}

export function walletTotals(w: Wallet, transactions: Transaction[], transfers: Transfer[]) {
  let totalIncome = 0,
    totalExpense = 0,
    transferIn = 0,
    transferOut = 0
  for (const t of transactions) {
    if (t.walletId !== w.id) continue
    if (t.type === 'income') totalIncome += t.amount
    else totalExpense += t.amount
  }
  for (const t of transfers) {
    if (t.toWalletId === w.id) transferIn += t.amount
    if (t.fromWalletId === w.id) transferOut += t.amount
  }
  return {
    ...w,
    totalIncome,
    totalExpense,
    transferIn,
    transferOut,
    balance: w.initialBalance + totalIncome - totalExpense + transferIn - transferOut,
  }
}

export function installment(d: Debt) {
  return (d.kind ?? 'debt') === 'debt' && (d.cashMoved === false || (d.cashMoved == null && !!d.legacyAsExpense))
}

export class FinanceError extends Error {}
export function errorMessage(err: unknown, fallback = 'Gagal menyimpan. Periksa koneksi lalu coba lagi.') {
  return err instanceof FinanceError ? err.message : fallback
}

export function progress(totalAmount: number, paidAmount: number) {
  if (
    !Number.isSafeInteger(totalAmount) ||
    totalAmount <= 0 ||
    !Number.isSafeInteger(paidAmount) ||
    paidAmount < 0 ||
    paidAmount > totalAmount
  ) {
    throw new FinanceError('Pembayaran di luar batas. Periksa total dan sisa tagihan terbaru.')
  }
  return { paidAmount, status: paidAmount === totalAmount ? ('paid' as const) : ('active' as const) }
}

export function daysUntil(due: number, today = Date.now()) {
  const localDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return (localDay(new Date(due)) - localDay(new Date(today))) / 86400000
}

/** Hanya rupiah bulat. Jangan mengubah "-10" atau "1,5" menjadi 10 atau 15. */
export function parseRupiah(input: unknown, allowNegative = false): number {
  if (typeof input === 'number') return Number.isSafeInteger(input) && (allowNegative || input >= 0) ? input : NaN
  if (typeof input !== 'string') return NaN
  const value = input.trim().replace(/^rp\.?\s*/i, '')
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,00?)?$/.test(value)) return NaN
  return parseRupiah(Number(value.split(',')[0].replaceAll('.', '')), allowNegative)
}
