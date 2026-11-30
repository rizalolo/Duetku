import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Receipt, ChevronLeft, ChevronRight, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useTransactions } from './useTransactions'
import { useWallets } from '../wallets/useWallets'
import { useCategories } from '../categories/useCategories'
import { useAuth } from '../auth/AuthContext'
import { TransactionFormSheet } from './TransactionFormSheet'
import { BudgetAlerts } from '../budgets/BudgetAlerts'
import { EmptyState } from '../../components/ui/EmptyState'
import { Celi, CeliAvatar } from '../../components/ui/Celi'
import { ChipIcon } from '../../components/ui/CategoryIcon'
import { Money } from '../../components/ui/Money'
import { formatRupiah, formatDate, monthKey } from '../../lib/format'
import { monthLabel, shiftMonth, weekLabel, weekRange, monthRange as monthRangeOf } from '../../lib/period'
import type { Transaction } from '../../types'

type Period = 'week' | 'month'

export function HomePage() {
  const { transactions, loading, updateTransaction, deleteTransaction } = useTransactions()
  const { wallets } = useWallets()
  const { categories } = useCategories()
  const { user } = useAuth()
  const [period, setPeriod] = useState<Period>('month')
  const [offset, setOffset] = useState(0)
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)

  const firstName = user?.displayName?.split(' ')[0] ?? ''

  function switchPeriod(p: Period) {
    setPeriod(p)
    setOffset(0)
  }

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  const [rangeStart, rangeEnd] = useMemo(
    () => (period === 'week' ? weekRange(offset) : monthRangeOf(shiftMonth(monthKey(), offset))),
    [period, offset]
  )
  const periodLabel = period === 'week' ? weekLabel(offset) : monthLabel(shiftMonth(monthKey(), offset))

  const periodTx = useMemo(
    () => transactions.filter((t) => t.date >= rangeStart && t.date < rangeEnd).sort((a, b) => b.date - a.date),
    [transactions, rangeStart, rangeEnd]
  )

  const totalIncome = periodTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = periodTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const net = totalIncome - totalExpense

  // Bar "keluar vs pemasukan": porsi putih = pengeluaran, kuning = sisa
  const spentPct = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : totalExpense > 0 ? 100 : 0
  const barFill = Math.min(100, spentPct)

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    periodTx.forEach((t) => {
      const key = formatDate(t.date)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(t)
    })
    return Array.from(map.entries())
  }, [periodTx])

  return (
    <div className="px-5 pt-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/lainnya" aria-label="Lainnya (pengaturan)">
            <CeliAvatar size={46} />
          </Link>
          <div className="min-w-0">
            <p className="text-sm text-text-muted leading-none truncate">Halo{firstName ? `, ${firstName}` : ''}</p>
            <h1 className="text-[26px] font-bold leading-tight">Beranda</h1>
          </div>
        </div>
        <div className="flex bg-surface border-2 border-border rounded-full p-1 text-sm shrink-0">
          {(['week', 'month'] as const).map((p) => (
            <button
              key={p}
              onClick={() => switchPeriod(p)}
              className={`px-4 py-1.5 rounded-full font-semibold ${period === p ? 'bg-brand text-white' : 'text-text-muted'}`}
            >
              {p === 'week' ? 'Minggu' : 'Bulan'}
            </button>
          ))}
        </div>
      </div>

      {/* Navigasi periode */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setOffset((o) => o - 1)}
          aria-label="Periode sebelumnya"
          className="w-10 h-10 rounded-full bg-surface border-2 border-border flex items-center justify-center text-text"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-bold text-base">{periodLabel}</span>
        <button
          onClick={() => setOffset((o) => o + 1)}
          disabled={offset >= 0}
          aria-label="Periode berikutnya"
          className="w-10 h-10 rounded-full bg-surface border-2 border-border flex items-center justify-center text-text disabled:opacity-35"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Kartu utama (maskot menyembul di kanan atas) */}
      <div className="relative mt-12 mb-5">
        <Celi mood={net < 0 ? 'worried' : 'smile'} size={112} className="absolute -top-[58px] right-3 z-10" />
        <div className="bg-hero text-white rounded-[24px] p-5 border-2 border-border card-shadow">
          <p className="text-sm text-white/85 mb-1">Arus Kas Bersih</p>
          <div className="mb-4">
            <Money value={net} size={40} showPlus />
          </div>

          <div className="h-3 rounded-full bg-accent border-2 border-border overflow-hidden mb-2">
            <div className="h-full bg-[#fffdf5]" style={{ width: `${barFill}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs mb-4 gap-2">
            <span className="text-white font-semibold">
              {totalIncome > 0
                ? `Keluar ${Math.round(spentPct)}% dari pemasukan`
                : totalExpense > 0
                  ? 'Belum ada pemasukan'
                  : 'Belum ada transaksi'}
            </span>
            {totalIncome > 0 && (
              <span className="text-accent font-bold shrink-0">
                {spentPct <= 100 ? `Sisa ${Math.round(100 - spentPct)}%` : 'Melebihi pemasukan'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="@container bg-surface text-text border-2 border-border rounded-2xl px-3 py-2.5 min-w-0">
              <p className="flex items-center gap-1.5 text-xs text-text-muted mb-0.5">
                <ArrowDownLeft className="w-3.5 h-3.5" /> Masuk
              </p>
              <FitRupiah value={totalIncome} />
            </div>
            <div className="@container bg-surface text-text border-2 border-border rounded-2xl px-3 py-2.5 min-w-0">
              <p className="flex items-center gap-1.5 text-xs text-text-muted mb-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" /> Keluar
              </p>
              <FitRupiah value={totalExpense} />
            </div>
          </div>
        </div>
      </div>

      <BudgetAlerts />

      {loading ? (
        <p className="text-text-muted text-sm text-center py-10">Memuat...</p>
      ) : wallets.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Buat dompet dulu"
          description="Sebelum mencatat transaksi, buat dompet di tab Akun terlebih dahulu."
        />
      ) : grouped.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Belum ada transaksi"
          description={`Tidak ada transaksi pada periode ${period === 'week' ? 'minggu' : 'bulan'} ini.`}
        />
      ) : (
        <div className="flex flex-col gap-5 pb-6">
          {grouped.map(([date, items]) => {
            const dayIncome = items.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
            const dayExpense = items.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
            const dayNet = dayIncome - dayExpense // arus kas bersih hari itu
            return (
            <div key={date}>
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-sm font-semibold text-text-muted">{date}</p>
                <p className={`font-num text-sm font-bold shrink-0 ${dayNet > 0 ? 'text-income' : dayNet < 0 ? 'text-expense' : 'text-text-muted'}`}>
                  {dayNet > 0 ? '+' : ''}
                  {formatRupiah(dayNet)}
                </p>
              </div>
              <div className="flex flex-col bg-surface border-2 border-border card-shadow rounded-[20px] px-3.5">
                {items.map((t, i) => {
                  const cat = categoryMap.get(t.categoryId)
                  return (
                    <button
                      key={t.id}
                      onClick={() => setEditingTx(t)}
                      className={`w-full flex items-center gap-3 py-3 text-left ${i > 0 ? 'border-t-2 border-dotted border-line' : ''}`}
                    >
                      <ChipIcon icon={cat?.icon ?? '❔'} size="lg" tone={t.type === 'income' ? 'income' : cat?.group ?? 'neutral'} />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{cat?.name ?? 'Tanpa kategori'}</p>
                        {t.description && <p className="text-sm text-text-muted truncate">{t.description}</p>}
                      </div>
                      <p
                        className={`font-num font-bold shrink-0 ${t.type === 'income' ? 'text-income' : 'text-expense'}`}
                      >
                        {t.type === 'income' ? '+' : '-'}
                        {formatRupiah(t.amount)}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
            )
          })}
        </div>
      )}

      {editingTx && (
        <TransactionFormSheet
          open
          onClose={() => setEditingTx(null)}
          initial={editingTx}
          onSubmit={async (payload) => {
            await updateTransaction(editingTx.id, payload)
          }}
          onDelete={() => deleteTransaction(editingTx.id)}
        />
      )}
    </div>
  )
}

/**
 * Nominal rupiah yang otomatis mengecil mengikuti lebar kotaknya, jadi selalu muat satu baris
 * dan tidak pernah terpotong ("…"). Ukuran maksimal 18px; makin panjang angkanya makin kecil.
 * Kotak pembungkusnya harus punya class `@container`.
 */
function FitRupiah({ value }: { value: number }) {
  const text = formatRupiah(value)
  return (
    <p
      className="font-num font-bold leading-tight whitespace-nowrap"
      style={{ fontSize: `clamp(10px, ${(100 / (text.length * 0.62)).toFixed(2)}cqw, 18px)` }}
    >
      {text}
    </p>
  )
}
