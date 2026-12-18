import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DailyLineChart } from '../../components/charts/DailyLineChart'
import { ChipIcon } from '../../components/ui/CategoryIcon'
import { dayOfMonth, formatRupiah } from '../../lib/format'
import { dailyFlowSeries } from '../../lib/stats'
import type { Category, Transaction } from '../../types'

interface DailySpendingProps {
  monthTx: Transaction[]
  month: string // 'YYYY-MM'
  categoryMap: Map<string, Category>
}

const signedRupiah = (v: number) => `${v > 0 ? '+' : ''}${formatRupiah(v)}`

/**
 * Arus kas bersih tiap hari dalam sebulan (pemasukan − pengeluaran) + rincian semua transaksi di hari yang dipilih.
 * "Tertinggi" dan rata-rata dihitung dari pengeluaran saja.
 */
export function DailySpending({ monthTx, month, categoryMap }: DailySpendingProps) {
  const series = useMemo(() => dailyFlowSeries(monthTx, month), [monthTx, month])
  const lastDay = Math.min(dayOfMonth(month), series.length)
  const visible = series.slice(0, lastDay)
  const totalExpense = visible.reduce((s, d) => s + d.expense, 0)
  const hasData = visible.some((d) => d.items.length > 0)
  const peak = visible.reduce<(typeof series)[number] | null>((best, d) => (d.expense > (best?.expense ?? 0) ? d : best), null)

  // Pilihan disimpan bersama bulannya, jadi otomatis kembali ke hari pengeluaran tertinggi saat ganti bulan
  const [pick, setPick] = useState<{ month: string; day: number } | null>(null)
  const fallbackDay = peak?.day ?? visible.find((d) => d.items.length > 0)?.day ?? null
  const selectedDay = pick && pick.month === month && pick.day <= lastDay ? pick.day : fallbackDay
  const selected = selectedDay !== null ? series[selectedDay - 1] : undefined
  const select = (day: number) => setPick({ month, day })

  const [y, m] = month.split('-').map(Number)
  const dayLabel = (day: number) =>
    new Date(y, m - 1, day).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })

  return (
    <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5 min-w-0">
      <h2 className="font-bold text-lg">Selisih harian</h2>
      {!hasData || !selected ? (
        <p className="text-sm text-text-muted mt-2">Belum ada pemasukan atau pengeluaran bulan ini.</p>
      ) : (
        <>
          <p className="text-xs text-text-muted mt-1">
            Selisih pemasukan dan pengeluaran tiap hari. Ketuk atau geser grafik untuk melihat rinciannya.
          </p>
          <p className="text-xs text-text-muted mb-3">
            Rata-rata pengeluaran <span className="nowrap-nums font-semibold text-text">{formatRupiah(totalExpense / lastDay)}</span>/hari
          </p>
          <DailyLineChart data={series} lastDay={lastDay} selectedDay={selectedDay} onSelect={select} />

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => select(selected.day - 1)}
              disabled={selected.day <= 1}
              aria-label="Hari sebelumnya"
              className="w-9 h-9 rounded-full bg-surface-raised border-2 border-border flex items-center justify-center shrink-0 disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0 text-center">
              <p className="font-bold text-[15px]">
                {dayLabel(selected.day)}
                {peak && peak.day === selected.day && (
                  <span className="ml-2 align-middle text-[10px] font-bold px-2 py-0.5 rounded-full bg-expense-soft text-expense inline-block">
                    Pengeluaran tertinggi
                  </span>
                )}
              </p>
              <p className={`font-num font-bold ${selected.net > 0 ? 'text-income' : selected.net < 0 ? 'text-expense' : 'text-text-muted'}`}>
                {signedRupiah(selected.net)}
              </p>
              {selected.items.length > 0 && (
                <p className="text-xs text-text-muted">
                  Masuk <span className="nowrap-nums">{formatRupiah(selected.income)}</span> · Keluar{' '}
                  <span className="nowrap-nums">{formatRupiah(selected.expense)}</span>
                </p>
              )}
            </div>
            <button
              onClick={() => select(selected.day + 1)}
              disabled={selected.day >= lastDay}
              aria-label="Hari berikutnya"
              className="w-9 h-9 rounded-full bg-surface-raised border-2 border-border flex items-center justify-center shrink-0 disabled:opacity-35"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {selected.items.length === 0 ? (
            <p className="text-sm text-text-muted text-center mt-3">Tidak ada transaksi di hari ini.</p>
          ) : (
            <div className="flex flex-col mt-2">
              {selected.items.map((t, i) => {
                const cat = categoryMap.get(t.categoryId)
                const income = t.type === 'income'
                return (
                  <div key={t.id} className={`flex items-center gap-3 py-2.5 ${i > 0 ? 'border-t-2 border-dotted border-line' : ''}`}>
                    <ChipIcon icon={cat?.icon ?? '❔'} size="md" tone={income ? 'income' : (cat?.group ?? 'neutral')} />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[15px] truncate">{cat?.name ?? 'Tanpa kategori'}</p>
                      {t.description && <p className="text-xs text-text-muted truncate">{t.description}</p>}
                    </div>
                    <p className={`font-num font-bold shrink-0 ${income ? 'text-income' : 'text-expense'}`}>
                      {income ? '+' : '-'}
                      {formatRupiah(t.amount)}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
