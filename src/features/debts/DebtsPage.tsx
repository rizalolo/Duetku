import { FitRupiah } from '../../components/ui/Money'
import { daysUntil, errorMessage, installment } from '../../lib/finance'
import { useState } from 'react'
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { isPaid, useDebts } from './useDebts'
import { DebtFormSheet } from './DebtFormSheet'
import { PaymentSheet } from './PaymentSheet'
import { EmptyState } from '../../components/ui/EmptyState'
import { formatDate, formatRupiah } from '../../lib/format'
import type { Debt, DebtKind } from '../../types'

function dueInfo(d: Debt): { text: string; tone: 'muted' | 'warn' | 'over' } {
  const days = daysUntil(d.dueDate)
  if (days < 0) return { text: `Terlambat ${-days} hari`, tone: 'over' }
  if (days === 0) return { text: 'Jatuh tempo hari ini', tone: 'warn' }
  if (days <= 7) return { text: `${days} hari lagi`, tone: 'warn' }
  return { text: `${days} hari lagi`, tone: 'muted' }
}

const toneClass = { muted: 'text-text-muted', warn: 'text-warn-text', over: 'text-expense' }

export function DebtsPage() {
  const { debts, loading, createDebt, changeDebt, payDebt, error } = useDebts()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Debt | null>(null)
  const [newKind, setNewKind] = useState<DebtKind>('debt')
  const [paying, setPaying] = useState<Debt | null>(null)

  const active = debts.filter((d) => !isPaid(d)).sort((a, b) => a.dueDate - b.dueDate)
  const paid = debts.filter(isPaid)
  const totalDebt = active.filter((d) => (d.kind ?? 'debt') === 'debt').reduce((s, d) => s + (d.totalAmount - d.paidAmount), 0)
  const totalReceivable = active.filter((d) => (d.kind ?? 'debt') === 'receivable').reduce((s, d) => s + (d.totalAmount - d.paidAmount), 0)

  function openCreate(kind: DebtKind) {
    setEditing(null)
    setNewKind(kind)
    setFormOpen(true)
  }

  async function handleDelete(d: Debt) {
    const msg = d.openingId ? ' Transaksi awal juga dibatalkan dan saldo dompet berubah.' : ' Riwayat transaksi lama tetap ada.'
    if (!confirm('Hapus catatan ini?' + msg)) return
    try { await changeDebt(d, null) }
    catch (err) { alert(errorMessage(err, 'Gagal menghapus catatan.')) }
  }

  const addButtons = (
    <div className="grid grid-cols-2 max-[360px]:grid-cols-1 gap-3 w-full">
      <button
        onClick={() => openCreate('debt')}
        className="flex items-center justify-center gap-1.5 bg-brand text-white rounded-2xl py-3.5 font-bold border-2 border-border shadow-[0_3px_0_var(--color-ol)]"
      >
        <Plus className="w-4 h-4" /> Catat utang
      </button>
      <button
        onClick={() => openCreate('receivable')}
        className="flex items-center justify-center gap-1.5 border-2 border-border text-text rounded-2xl py-3.5 font-bold"
      >
        <Plus className="w-4 h-4" /> Catat piutang
      </button>
    </div>
  )

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-surface border-2 border-border card-shadow rounded-2xl p-4 min-w-0 @container">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-7 h-7 rounded-lg bg-expense-soft text-expense flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
            </span>
            <span className="text-sm font-semibold text-text-muted">Utang</span>
          </div>
          <FitRupiah value={totalDebt} max={24} />
        </div>
        <div className="bg-surface border-2 border-border card-shadow rounded-2xl p-4 min-w-0 @container">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-7 h-7 rounded-lg bg-income-soft text-income flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" strokeWidth={2.4} />
            </span>
            <span className="text-sm font-semibold text-text-muted">Piutang</span>
          </div>
          <FitRupiah value={totalReceivable} max={24} />
        </div>
      </div>

      {error ? <p className="text-expense">{error}</p> : loading ? (
        <p className="text-text-muted text-sm text-center py-10">Memuat...</p>
      ) : debts.length === 0 ? (
        <EmptyState
          title="Belum ada utang atau piutang"
          description="Catat di sini supaya tidak ada yang terlupa."
          action={addButtons}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 mb-4">
            {[...active, ...paid].map((d) => {
              const kind = d.kind ?? 'debt'
              const isDebtKind = kind === 'debt'
              const done = isPaid(d)
              const info = dueInfo(d)
              const pct = Math.min(100, (d.paidAmount / d.totalAmount) * 100)
              return (
                <div
                  key={d.id}
                  className={`bg-surface border-2 border-border card-shadow rounded-[20px] p-5 ${done ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full font-bold mb-1.5 ${
                          isDebtKind ? 'bg-expense-soft text-expense' : 'bg-income-soft text-income'
                        }`}
                      >
                        {isDebtKind ? 'Utang' : 'Piutang'}
                      </span>
                      <p className="font-bold text-lg leading-tight truncate" style={{ fontFamily: 'var(--font-display)' }}>
                        {d.name}
                      </p>
                      {installment(d) && <p className="text-xs text-warn-text mb-1">Cicilan masuk pengeluaran</p>}
                      {d.notes && <p className="text-sm text-text-muted truncate">{d.notes}</p>}
                    </div>
                    <div className="flex shrink-0 -mr-2 -mt-1">
                      <button
                        onClick={() => {
                          setEditing(d)
                          setFormOpen(true)
                        }}
                        className="p-2 text-text-muted"
                        aria-label={`Edit ${d.name}`}
                      >
                        <Pencil className="w-[18px] h-[18px]" />
                      </button>
                      <button onClick={() => handleDelete(d)} className="p-2 text-text-muted" aria-label={`Hapus ${d.name}`}>
                        <Trash2 className="w-[18px] h-[18px]" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-x-2.5 flex-wrap mb-2.5">
                    <span className="font-num font-bold text-2xl">{formatRupiah(d.paidAmount)}</span>
                    <span className="nowrap-nums text-sm text-text-muted">dari {formatRupiah(d.totalAmount)}</span>
                  </div>
                  <div className={`h-2.5 rounded-full overflow-hidden mb-3 ${isDebtKind ? 'bg-expense-soft' : 'bg-income-soft'}`}>
                    <div
                      className={`h-full rounded-full ${isDebtKind ? 'bg-expense' : 'bg-income'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[13px] gap-2 flex-wrap">
                    {done ? (
                      <span className="text-income font-bold">Lunas</span>
                    ) : (
                      <span className={`font-semibold ${toneClass[info.tone]}`}>
                        {info.text} · {formatDate(d.dueDate)}
                      </span>
                    )}
                    {!done && (
                      <button onClick={() => setPaying(d)} className="text-brand-ink font-bold text-sm shrink-0">
                        {isDebtKind ? 'Bayar' : 'Terima'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
          {addButtons}
          <div className="h-2" />
        </>
      )}

      {formOpen && (
        <DebtFormSheet
          open
          onClose={() => setFormOpen(false)}
          initial={editing ?? undefined}
          defaultKind={newKind}
          onSubmit={async (p) => {
            if (editing) await changeDebt(editing, p)
            else await createDebt(p)
          }}
        />
      )}
      {paying && <PaymentSheet debt={paying} onClose={() => setPaying(null)} onSubmit={(amt, walletId) => payDebt(paying, walletId, amt)} />}
    </div>
  )
}
