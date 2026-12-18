import test from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import { parseRupiah, categoryGroup, summarize, daysUntil, walletTotals, progress } from '../src/lib/finance.ts'
import { dailyFlowSeries, expenseSplit, totalsByCategory, filterByMonth } from '../src/lib/stats.ts'
import { buildWorkbook } from '../src/lib/exportExcel.ts'
import { parseImportRows, readTransactionSheet } from '../src/lib/importExcel.ts'
import { generateMonthlyInsight } from '../src/lib/insights.ts'
import { planMerge } from '../src/features/categories/duplicates.ts'

const date = new Date(2026, 11, 1, 0, 5).getTime()
const wallets = [
  { id: 'w', name: 'Utama', initialBalance: 300 },
  { id: 'b', name: 'Bank', initialBalance: 0 },
]
const categories = [
  ['Gaji', 'income', null],
  ['Derma', 'expense', 'social'],
  ['Investasi', 'expense', 'savings'],
  ['Pinjam', 'income', 'debt'],
  ['Bayar Hutang', 'expense', null],
  ['Meminjamkan', 'expense', 'receivable'],
  ['Terima Piutang', 'income', null],
  ['Makan', 'expense', 'needs'],
  ['Nonton', 'expense', 'wants'],
].map(([name, type, group], i) => ({ id: String(i), name, type, group, createdAt: i }))
const cats = new Map(categories.map((c) => [c.id, c]))
function tx(index, amount, extra = {}) {
  const c = categories[index]
  return {
    id: String(index),
    categoryId: c.id,
    walletId: 'w',
    type: c.type,
    date,
    amount,
    description: '',
    source: 'manual',
    ...extra,
  }
}
const transactions = [
  tx(0, 1000),
  tx(1, 100),
  tx(2, 250),
  tx(3, 400),
  tx(4, 200),
  tx(5, 100),
  tx(6, 75),
  tx(7, 50),
  tx(8, 25),
  tx(4, 60, { id: 'paylater', source: 'debt', asExpense: true }),
]
const report = summarize(transactions, cats)
const transfers = [{ id: '1', date, fromWalletId: 'w', toWalletId: 'b', amount: 80, note: 'Tunai' }]
const adjustments = [
  { id: '2', createdAt: date, walletId: 'w', walletName: 'Utama', before: 120, after: 70, difference: -50 },
]
const data = { transactions, categories, wallets, transfers, adjustments, budgets: [], debts: [] }

test('Ikhtisar memisahkan keempat arah pinjaman dan tabungan, termasuk cicilan belanja di pengeluaran', () => {
  assert.deepEqual(report.separate, { borrowed: 400, repaid: 200, lent: 100, received: 75, savings: 250 })
  assert.equal(report.income, 1000)
  assert.equal(report.expense, 235)
  assert.deepEqual(expenseSplit(transactions, cats), {
    needs: 50,
    wants: 25,
    social: 100,
    installments: 60,
    other: 0,
    total: 235,
  })
  const rows = totalsByCategory(report.regular, cats, 'expense')
  assert.equal(rows[0].name, 'Derma')
  assert.equal(
    rows.reduce((s, r) => s + r.total, 0),
    235
  )
  assert.equal(dailyFlowSeries(report.regular, '2026-12')[0].net, 765)
  assert.equal(filterByMonth(transactions, '2026-11').length, 0)
})

test('Insight tetap tersedia di bulan yang hanya berisi pinjaman', () => {
  const info = summarize([transactions[3]], cats)
  const insight = generateMonthlyInsight({
    ...info,
    split: expenseSplit([], cats),
    topExpense: [],
    expenseChangePct: null,
  })
  assert.match(insight.bullets.join(' '), /Utang.*400/)
})

test('Jumlah saldo mengikuti semua mutasi, transfer tidak mengubah total', () => {
  assert.equal(walletTotals(wallets[0], transactions, transfers).balance, 910)
  assert.equal(walletTotals(wallets[1], transactions, transfers).balance, 80)
  assert.equal(walletTotals(wallets[0], transactions, []).balance, 990)
})

test('Kategori lama dan kategori yang dihapus tidak mengubah arti pinjaman', () => {
  assert.equal(categoryGroup(categories[4]), 'debt')
  assert.equal(categoryGroup({ ...categories[6], id: 'sys-receivable', name: 'Baru' }), 'receivable')
  const history = summarize([tx(4, 100, { source: 'debt' }), tx(2, 50, { groupAtEntry: 'savings' })], new Map())
  assert.equal(history.expense, 0)
  assert.equal(history.separate.repaid, 100)
  assert.equal(history.separate.savings, 50)
})

test('Jatuh tempo berdasarkan hari kalender lokal', () => {
  assert.equal(daysUntil(new Date(2026, 11, 1, 23, 59).getTime(), date), 0)
  assert.equal(daysUntil(new Date(2026, 10, 30, 23, 59).getTime(), date), -1)
  assert.equal(daysUntil(new Date(2026, 11, 2, 23, 59).getTime(), date), 1)
})

test('Validasi nominal dan batas pembayaran', () => {
  for (const bad of ['-1', '1,5', '3.2', '', '1e5', Infinity, 1.2, '999999999999999999999'])
    assert.ok(Number.isNaN(parseRupiah(bad)))
  assert.equal(parseRupiah('Rp 1.000.000,00'), 1000000)
  assert.equal(parseRupiah('-500', true), -500)
  assert.throws(() => progress(30, 31))
  assert.throws(() => progress(30, -1))
  assert.equal(progress(30, 30).status, 'paid')
})

test('Gabung kategori mempertahankan kategori tertua, memindahkan transaksi dan anggaran', () => {
  const old = categories[7]
  const duplicate = { ...old, id: 'new', name: ' makan ', createdAt: 100 }
  const plan = planMerge(
    [...categories, duplicate],
    [{ id: 'x', categoryId: 'new' }],
    [{ id: 'y', categoryIds: ['new', '7'] }]
  )
  assert.deepEqual(plan, {
    categoryDeletes: ['new'],
    transactionUpdates: [{ id: 'x', categoryId: '7' }],
    budgetUpdates: [{ id: 'y', categoryIds: ['7'] }],
  })
})

const encode = (wb) => XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true })
test('Excel tujuh sheet dapat dibaca ulang dan ringkasan cocok dengan Ikhtisar', async () => {
  const buf = encode(await buildWorkbook(data))
  const wb = XLSX.read(buf)
  const rows = (name) => XLSX.utils.sheet_to_json(wb.Sheets[name])
  assert.equal(wb.SheetNames.length, 7)
  assert.equal(rows('Penyesuaian Saldo')[0].Selisih, -50)
  assert.equal(rows('Transfer')[0].Jumlah, 80)
  assert.equal(rows('Ringkasan Bulanan')[0].Pengeluaran, 235)
  assert.equal(rows('Ringkasan Bulanan')[0]['Utang dibayar'], 200)
  const raw = await readTransactionSheet(buf)
  assert.equal(raw.length, 10)
  assert.equal(raw[2].Kelompok, 'Tabungan & Investasi')
  assert.equal(raw[9].Ikhtisar, 'Pengeluaran')
  assert.equal(parseImportRows(raw, categories, wallets, transactions).valid.length, 0)
  const imported = parseImportRows(raw, categories, wallets)
  assert.equal(imported.valid.length, 9)
  assert.equal(imported.valid[0].date, date)
  assert.equal(imported.errors.length, 1)
})

test('File kosong mempertahankan header, file tanpa Transaksi ditolak', async () => {
  const wb = await buildWorkbook({ ...data, transactions: [] })
  assert.equal(wb.Sheets.Transaksi.A1.v, 'Tanggal')
  assert.deepEqual(await readTransactionSheet(encode(wb)), [])
  wb.SheetNames = ['Transfer']
  await assert.rejects(readTransactionSheet(encode(wb)), /Transaksi/)
})

test('Tanggal kalender tidak valid, nominal negatif, dan jam di luar batas ditolak', () => {
  const base = {
    Tanggal: '2026-12-01',
    Jam: '00:05',
    Kategori: 'Derma',
    Dompet: 'Utama',
    Jumlah: '2.000',
    Tipe: 'Pengeluaran',
  }
  const r = parseImportRows(
    [base, { ...base, Tanggal: '2026-02-30' }, { ...base, Jam: '24:15' }, { ...base, Jumlah: '-1' }],
    categories,
    wallets
  )
  assert.equal(r.valid.length, 1)
  assert.equal(r.valid[0].date, date)
  assert.equal(r.errors.length, 3)
})
