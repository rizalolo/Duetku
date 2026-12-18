import { useState } from 'react'
import { Plus, BarChart3, Pencil, Trash2, TrendingUp, TrendingDown } from 'lucide-react'
import { budgetStatus, useBudgets } from './useBudgets'
import { BudgetFormSheet } from './BudgetFormSheet'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Celi } from '../../components/ui/Celi'
import { useCategories } from '../categories/useCategories'
import { dayOfMonth, daysInMonth, formatRupiah, monthKey } from '../../lib/format'
import type { BudgetProgress } from '../../types'

const barColor = { ok: 'bg-brand', warning: 'bg-warn', over: 'bg-expense' }
const trackColor = { ok: 'bg-brand-soft', warning: 'bg-warn-soft', over: 'bg-expense-soft' }
const statusText = { ok: 'text-text-muted', warning: 'text-warn-text', over: 'text-expense' }

export function BudgetsPage() {
  const month = monthKey()
  const { budgets, daysLeft, loading, error, addBudget, updateBudget, deleteBudget } = useBudgets(month)
  const { categories } = useCategories()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetProgress | null>(null)

  const catMap = new Map(categories.map((c) => [c.id, c]))
  const idealPct = (dayOfMonth(month) / daysInMonth(month)) * 100
  const anyWarning = budgets.some((b) => b.limitAmount > 0 && budgetStatus(b.percentage) !== 'ok')

  function openCreate() {
    setEditing(null)
    setSheetOpen(true)
  }
  function openEdit(b: BudgetProgress) {
    setEditing(b)
    setSheetOpen(true)
  }
  async function handleDelete(id: string) {
    if (confirm('Hapus anggaran ini? Transaksi tidak ikut terhapus.')) {
      try { await deleteBudget(id) } catch { alert('Gagal menghapus anggaran.') }
    }
  }

  if (error) return <p className="text-expense">{error}</p>
  return (
    <div>
      {/* Kartu bulan berjalan */}
      <div className="flex items-center gap-3 bg-surface border-2 border-border card-shadow rounded-[20px] p-5 mb-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text-muted">Bulan ini</p>
          <p className="font-display text-[28px] font-bold leading-tight mb-2.5" style={{ fontFamily: 'var(--font-display)' }}>
            Sisa {daysLeft} hari
          </p>
          <div className="h-3.5 rounded-full bg-brand-soft border-2 border-border overflow-hidden mb-2">
            <div className="h-full rounded-full bg-brand" style={{ width: `${idealPct}%` }} />
          </div>
          <p className="text-xs text-text-muted">
            Garis hitam pada tiap anggaran menandai laju ideal hari ini ({Math.round(idealPct)}%).
          </p>
        </div>
        <Celi mood={anyWarning ? 'worried' : 'smile'} size={84} className="shrink-0" />
      </div>

      {loading ? (
        <p className="text-text-muted text-sm text-center py-10">Memuat...</p>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada anggaran"
          description="Buat anggaran, pilih kategori yang masuk, dan tentukan limit bulanannya."
          action={<Button onClick={openCreate}>Buat Anggaran</Button>}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {budgets.map((b) => {
            const status = budgetStatus(b.percentage)
            const expectedSoFar = b.dailyPace * dayOfMonth(month)
            const aheadOfPace = b.spent > expectedSoFar
            return (
              <div key={b.id} className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[22px] leading-tight truncate" style={{ fontFamily: 'var(--font-display)' }}>
                      {b.name}
                    </p>
                    <p className="text-sm text-text-muted truncate">
                      {b.categoryIds.map((id) => catMap.get(id)?.name).filter(Boolean).join(', ') || 'Kategori terhapus'}
                    </p>
                  </div>
                  <div className="flex shrink-0 -mr-2 -mt-1">
                    <button onClick={() => openEdit(b)} className="p-2 text-text-muted" aria-label={`Edit ${b.name}`}>
                      <Pencil className="w-[18px] h-[18px]" />
                    </button>
                    <button onClick={() => handleDelete(b.id)} className="p-2 text-text-muted" aria-label={`Hapus ${b.name}`}>
                      <Trash2 className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline gap-x-2.5 gap-y-0 flex-wrap mb-3">
                  <span className="font-num font-bold text-[32px] leading-tight">{formatRupiah(b.spent)}</span>
                  <span className="nowrap-nums text-sm text-text-muted">dari {formatRupiah(b.limitAmount)}</span>
                </div>

                {/* Bar + garis laju ideal */}
                <div className="relative mb-3">
                  <div className={`h-4 rounded-full overflow-hidden border-2 border-border ${trackColor[status]}`}>
                    <div className={`h-full rounded-full ${barColor[status]}`} style={{ width: `${Math.min(100, b.percentage)}%` }} />
                  </div>
                  <span
                    className="absolute -top-1 h-6 w-[3px] rounded-full bg-text"
                    style={{ left: `calc(${Math.min(100, idealPct)}% - 1.5px)` }}
                    aria-hidden
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className={`font-bold truncate ${statusText[status]}`}>
                    {Math.round(b.percentage)}% terpakai ·{' '}
                    {b.remaining >= 0 ? `sisa ${formatRupiah(b.remaining)}` : `lebih ${formatRupiah(-b.remaining)}`}
                  </span>
                  <span className="text-text-muted nowrap-nums shrink-0">jatah {formatRupiah(b.dailyPace)}/hari</span>
                </div>

                {status !== 'over' && (
                  <div
                    className={`mt-3 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold ${
                      aheadOfPace ? 'bg-warn-soft text-warn-text' : 'bg-brand-tint text-brand-ink'
                    }`}
                  >
                    {aheadOfPace ? <TrendingUp className="w-4 h-4 shrink-0" /> : <TrendingDown className="w-4 h-4 shrink-0" />}
                    {aheadOfPace ? 'Pengeluaran di atas laju harian anggaran' : 'Pengeluaran masih di bawah laju harian anggaran'}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {!loading && budgets.length > 0 && (
        <button
          onClick={openCreate}
          className="mt-4 mb-2 w-full flex items-center justify-center gap-2 border-2 border-dashed border-border text-text rounded-2xl py-4 font-bold"
        >
          <Plus className="w-5 h-5" /> Buat Anggaran
        </button>
      )}

      {sheetOpen && (
        <BudgetFormSheet
          open
          onClose={() => setSheetOpen(false)}
          initial={editing ?? undefined}
          onSubmit={async (payload) => {
            if (editing) await updateBudget(editing.id, payload)
            else await addBudget(payload)
          }}
        />
      )}
    </div>
  )
}
