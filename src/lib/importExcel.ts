import { parseRupiah, categoryGroup } from './finance.ts'
import type { Category, Transaction, Wallet } from '../types'

export interface ImportRowError {
  row: number
  reason: string
}

export interface ImportResult {
  valid: Omit<Transaction, 'id' | 'createdAt'>[]
  errors: ImportRowError[]
}

function normalizeKey(k: string): string {
  return k.trim().toLowerCase()
}

function pick(row: Record<string, unknown>, ...names: string[]): unknown {
  const map = new Map(Object.entries(row).map(([k, v]) => [normalizeKey(k), v]))
  for (const n of names) {
    const v = map.get(normalizeKey(n))
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

function parseDate(dateVal: unknown, timeVal: unknown): number | null {
  let date: Date
  if (dateVal instanceof Date) date = new Date(dateVal)
  else if (typeof dateVal === 'string') {
    const match = dateVal.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return null
    const [, y, m, d] = match.map(Number)
    date = new Date(y, m - 1, d)
    if (date.getFullYear() !== y || date.getMonth() + 1 !== m || date.getDate() !== d) return null
  } else if (typeof dateVal === 'number') {
    const utc = new Date(Math.round((dateVal - 25569) * 86400000))
    date = new Date(
      utc.getUTCFullYear(),
      utc.getUTCMonth(),
      utc.getUTCDate(),
      utc.getUTCHours(),
      utc.getUTCMinutes()
    )
  } else return null

  if (typeof timeVal === 'string') {
    const m = timeVal.trim().match(/^(\d{1,2}):(\d{2})(?::([0-5]\d))?$/)
    if (!m || Number(m[1]) >= 24 || Number(m[2]) >= 60) return null
    date.setHours(Number(m[1]), Number(m[2]), Number(m[3] ?? 0), 0)
  } else if (timeVal instanceof Date) date.setHours(timeVal.getHours(), timeVal.getMinutes(), 0, 0)
  else if (typeof timeVal === 'number' && timeVal >= 0 && timeVal < 1)
    date.setHours(0, 0, Math.min(86399, Math.round(timeVal * 86400)), 0)
  else if (timeVal != null) return null
  return Number.isFinite(date.getTime()) ? date.getTime() : null
}

function matchKey(t: Omit<Transaction, 'id' | 'createdAt'>) {
  return JSON.stringify([
    t.type,
    t.amount,
    Math.floor(t.date / 60000),
    t.categoryId,
    t.walletId,
    t.description.trim(),
  ])
}

/**
 * Parse baris mentah hasil XLSX.utils.sheet_to_json (sheet 'Transaksi', cocok dengan format
 * Ekspor Excel) menjadi transaksi siap simpan. Kategori & dompet dicocokkan by nama (case-
 * insensitive) ke data yang sudah ada — baris dengan nama yang tidak ketemu akan dilaporkan
 * sebagai error, bukan auto-dibuatkan, supaya tidak muncul kategori/dompet duplikat karena typo.
 */
export function parseImportRows(
  rows: Record<string, unknown>[],
  categories: Category[],
  wallets: Wallet[],
  existing: Transaction[] = []
): ImportResult {
  const valid: Omit<Transaction, 'id' | 'createdAt'>[] = []
  const errors: ImportRowError[] = []

  const known = new Map<string, number>()
  for (const t of existing) {
    const key = matchKey(t)
    known.set(key, (known.get(key) ?? 0) + 1)
  }
  rows.forEach((row, i) => {
    const rowNum = i + 2 // +1 header, +1 karena index mulai 0
    if (
      String(pick(row, 'Sumber', 'Source') ?? '')
        .trim()
        .toLowerCase() === 'debt'
    ) {
      return errors.push({
        row: rowNum,
        reason: 'Transaksi otomatis pinjaman dikelola dari menu Utang & Piutang.',
      })
    }
    const typeRaw = String(pick(row, 'Tipe', 'Type') ?? '')
      .trim()
      .toLowerCase()
    const type =
      typeRaw === 'pengeluaran' || typeRaw === 'expense'
        ? 'expense'
        : typeRaw === 'pemasukan' || typeRaw === 'income'
          ? 'income'
          : null
    if (!type)
      return errors.push({ row: rowNum, reason: `Tipe "${typeRaw}" tidak dikenali (harus Pemasukan/Pengeluaran)` })

    const amount = parseRupiah(pick(row, 'Jumlah', 'Amount'))
    if (!amount || amount <= 0) return errors.push({ row: rowNum, reason: 'Jumlah tidak valid' })

    const date = parseDate(pick(row, 'Tanggal', 'Date'), pick(row, 'Jam', 'Time'))
    if (date === null) return errors.push({ row: rowNum, reason: 'Tanggal tidak valid (format: YYYY-MM-DD)' })

    const categoryName = String(pick(row, 'Kategori', 'Category') ?? '').trim()
    const matches = categories.filter(
      (c) => c.type === type && c.name.toLowerCase() === categoryName.toLowerCase()
    )
    if (matches.length > 1)
      return errors.push({ row: rowNum, reason: 'Ada lebih dari satu kategori dengan nama ini.' })
    const category = matches[0]
    if (!category)
      return errors.push({ row: rowNum, reason: `Kategori "${categoryName}" (${type}) tidak ditemukan` })

    const walletName = String(pick(row, 'Dompet', 'Wallet') ?? '').trim()
    const found = wallets.filter((w) => w.name.toLowerCase() === walletName.toLowerCase())
    if (found.length > 1)
      return errors.push({ row: rowNum, reason: 'Ada lebih dari satu dompet dengan nama ini.' })
    const wallet = found[0]
    if (!wallet) return errors.push({ row: rowNum, reason: `Dompet "${walletName}" tidak ditemukan` })

    const description = String(pick(row, 'Deskripsi', 'Description') ?? '')

    const data: Omit<Transaction, 'id' | 'createdAt'> = {
      groupAtEntry: categoryGroup(category),
      type,
      amount,
      date,
      categoryId: category.id,
      walletId: wallet.id,
      description,
      source: 'import',
    }
    const key = matchKey(data)
    const count = known.get(key) ?? 0
    if (count > 0) {
      known.set(key, count - 1)
      return errors.push({ row: rowNum, reason: 'Transaksi yang sama sudah ada.' })
    }
    valid.push(data)
  })

  return { valid, errors }
}

export async function readTransactionSheet(buf: ArrayBuffer) {
  const XLSX = await import('xlsx')
  const wb = XLSX.read(buf, { cellDates: true, cellHTML: false, cellFormula: false })
  const name = wb.SheetNames.find((n) => n.trim().toLowerCase() === 'transaksi')
  if (!name) throw new Error('Sheet Transaksi tidak ditemukan.')
  const sheet = wb.Sheets[name]
  if (!sheet['!ref']) return []
  // Batasi pembacaan area kosong pada file dengan format sampai ujung lembar.
  const range = XLSX.utils.decode_range(sheet['!ref'])
  const cells = Object.keys(sheet).filter((key) => /^[A-Z]+[0-9]+$/.test(key))
  if (!cells.length) return []
  let lastCol = 0
  for (const address of cells) lastCol = Math.max(lastCol, XLSX.utils.decode_cell(address).c)
  range.e.c = Math.min(range.e.c, lastCol)
  if ((range.e.r - range.s.r + 1) * (range.e.c - range.s.c + 1) > 2000000) {
    throw new Error('Rentang lembar terlalu besar.')
  }
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '', range })
}
