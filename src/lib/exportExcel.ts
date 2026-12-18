import type { BalanceAdjustment, Budget, Category, Debt, Transaction, Transfer, Wallet } from '../types'
import { expenseSplit } from './stats.ts'
import { groupLabel, reportGroup, summarize, transactionGroup } from './finance.ts'
import { toLocalInputValue } from './format.ts'

interface ExportData {
  transactions: Transaction[]
  categories: Category[]
  wallets: Wallet[]
  budgets: Budget[]
  debts: Debt[]
  transfers: Transfer[]
  adjustments: BalanceAdjustment[]
}

const dateStr = (ms: number) => toLocalInputValue(ms).slice(0, 10)
const timeStr = (ms: number) => toLocalInputValue(ms).slice(11)
const labels = { ...groupLabel, income: 'Pemasukan', expense: 'Pengeluaran' }

export async function buildWorkbook(data: ExportData) {
  const XLSX = await import('xlsx')
  const cats = new Map(data.categories.map((c) => [c.id, c]))
  const wallets = new Map(data.wallets.map((w) => [w.id, w.name]))
  const wallet = (id: string) => wallets.get(id) ?? 'Dompet terhapus'
  const months = new Map<string, Transaction[]>()
  const rows = [...data.transactions]
    .sort((a, b) => a.date - b.date)
    .map((t) => {
      const date = dateStr(t.date)
      const month = date.slice(0, 7)
      if (!months.has(month)) months.set(month, [])
      months.get(month)!.push(t)
      const group = transactionGroup(t, cats)
      return {
        Tanggal: date,
        Jam: timeStr(t.date),
        Bulan: month,
        Hari: new Date(t.date).toLocaleDateString('id-ID', { weekday: 'long' }),
        Tipe: t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        Kategori: cats.get(t.categoryId)?.name ?? 'Tanpa kategori',
        Kelompok: group ? groupLabel[group] : '-',
        Dompet: wallet(t.walletId),
        Jumlah: t.amount,
        Deskripsi: t.description,
        Sumber: t.source,
        Ikhtisar: labels[reportGroup(t, cats)],
      }
    })
  const monthlyRows = [...months].map(([month, tx]) => {
    const { regular, income, expense, separate } = summarize(tx, cats)
    const split = expenseSplit(regular, cats)
    return {
      Bulan: month,
      Pemasukan: income,
      Pengeluaran: expense,
      Selisih: income - expense,
      Kebutuhan: split.needs,
      Keinginan: split.wants,
      'Sosial & Keluarga': split.social,
      'Cicilan belanja': split.installments,
      'Tanpa kelompok': split.other,
      'Tabungan & Investasi': separate.savings,
      'Utang diterima': separate.borrowed,
      'Utang dibayar': separate.repaid,
      'Piutang diberikan': separate.lent,
      'Piutang kembali': separate.received,
      'Jumlah Transaksi': tx.length,
    }
  })
  const transferRows = [...data.transfers]
    .sort((a, b) => a.date - b.date)
    .map((t) => ({
      Tanggal: dateStr(t.date),
      Jam: timeStr(t.date),
      Dari: wallet(t.fromWalletId),
      Ke: wallet(t.toWalletId),
      Jumlah: t.amount,
      Catatan: t.note,
    }))
  const adjustments = [...data.adjustments]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((a) => ({
      Tanggal: dateStr(a.createdAt),
      Jam: timeStr(a.createdAt),
      Dompet: a.walletName,
      'Saldo sebelum': a.before,
      'Saldo sesudah': a.after,
      Selisih: a.difference,
    }))
  const budgets = data.budgets.map((b) => ({
    Nama: b.name,
    'Limit per Bulan': b.limitAmount,
    Kategori: b.categoryIds.map((id) => cats.get(id)?.name ?? 'Tanpa kategori').join(', '),
  }))
  const debts = data.debts.map((d) => ({
    Nama: d.name,
    Jenis: d.kind === 'receivable' ? 'Piutang' : 'Utang',
    Total: d.totalAmount,
    'Sudah Dibayar': d.paidAmount,
    Sisa: d.totalAmount - d.paidAmount,
    Tenggat: dateStr(d.dueDate),
    Status: d.paidAmount >= d.totalAmount ? 'Lunas' : 'Aktif',
    'Uang saat dicatat':
      d.cashMoved == null
        ? 'Data lama'
        : !d.cashMoved
          ? 'Tidak berpindah'
          : d.kind === 'debt'
            ? 'Masuk'
            : 'Keluar',
    Catatan: d.notes,
  }))
  const info = [
    {
      Sheet: 'Transaksi',
      Keterangan: 'Tipe menunjukkan arah uang di dompet. Kolom Ikhtisar menentukan perhitungan laporan.',
    },
    {
      Sheet: 'Ringkasan Bulanan',
      Keterangan: 'Selisih = pemasukan − pengeluaran. Cicilan belanja sudah termasuk dalam pengeluaran.',
    },
    { Sheet: 'Transfer', Keterangan: 'Perpindahan antardompet. Jumlah saldo seluruh dompet tetap.' },
    {
      Sheet: 'Penyesuaian Saldo',
      Keterangan: 'Koreksi dari Edit Dompet sejak pembaruan. Tidak masuk pemasukan atau pengeluaran.',
    },
    { Sheet: 'Anggaran', Keterangan: 'Batas pengeluaran bulanan untuk kategori yang dipilih.' },
    { Sheet: 'Hutang', Keterangan: 'Posisi terakhir utang dan piutang saat ekspor.' },
    {
      Sheet: 'Impor',
      Keterangan: 'Hanya sheet Transaksi yang dibaca. Transaksi otomatis pinjaman dilewati untuk menjaga progres.',
    },
    {
      Sheet: 'Diekspor',
      Keterangan: dateStr(Date.now()) + ' ' + timeStr(Date.now()) + ' waktu lokal. Seluruh nilai dalam rupiah.',
    },
  ]
  const wb = XLSX.utils.book_new()
  // Pertahankan header walau kosong. Nilai rupiah tetap berupa angka saat dibuka di Excel.
  function add(name: string, records: object[], headers: string[]) {
    const keys = records.length ? Object.keys(records[0]) : headers
    const ws = XLSX.utils.json_to_sheet(records, { header: keys })
    ws['!cols'] = keys.map((key, i) => {
      let width = Math.max(13, key.length + 4)
      for (let r = 1; r <= records.length; r++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c: i })]
        if (!cell) continue
        if (cell.t === 'n' && key !== 'Jumlah Transaksi') cell.z = '#,##0;[Red](#,##0);0'
        width = Math.max(width, cell.t === 'n' ? 19 : String(cell.v).length + 3)
      }
      return { wch: Math.min(key === 'Keterangan' ? 112 : 46, width) }
    })
    if (records.length && name !== 'Info') ws['!autofilter'] = { ref: ws['!ref']! }
    XLSX.utils.book_append_sheet(wb, ws, name)
  }
  add('Transaksi', rows, [
    'Tanggal',
    'Jam',
    'Bulan',
    'Hari',
    'Tipe',
    'Kategori',
    'Kelompok',
    'Dompet',
    'Jumlah',
    'Deskripsi',
    'Sumber',
    'Ikhtisar',
  ])
  add('Ringkasan Bulanan', monthlyRows, [
    'Bulan',
    'Pemasukan',
    'Pengeluaran',
    'Selisih',
    'Kebutuhan',
    'Keinginan',
    'Sosial & Keluarga',
    'Cicilan belanja',
    'Tanpa kelompok',
    'Tabungan & Investasi',
    'Utang diterima',
    'Utang dibayar',
    'Piutang diberikan',
    'Piutang kembali',
    'Jumlah Transaksi',
  ])
  add('Transfer', transferRows, ['Tanggal', 'Jam', 'Dari', 'Ke', 'Jumlah', 'Catatan'])
  add('Penyesuaian Saldo', adjustments, ['Tanggal', 'Jam', 'Dompet', 'Saldo sebelum', 'Saldo sesudah', 'Selisih'])
  add('Anggaran', budgets, ['Nama', 'Limit per Bulan', 'Kategori'])
  add('Hutang', debts, [
    'Nama',
    'Jenis',
    'Total',
    'Sudah Dibayar',
    'Sisa',
    'Tenggat',
    'Status',
    'Uang saat dicatat',
    'Catatan',
  ])
  add('Info', info, [])
  return wb
}

export async function exportToExcel(data: ExportData) {
  const XLSX = await import('xlsx')
  XLSX.writeFile(await buildWorkbook(data), `keuangan-${dateStr(Date.now())}.xlsx`, { compression: true })
}
