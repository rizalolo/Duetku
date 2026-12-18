import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowDown, ArrowUp, Check, TriangleAlert, Lightbulb, TrendingUp, TrendingDown } from 'lucide-react'
import { useAnalytics } from './useAnalytics'
import { DonutChart } from '../../components/charts/DonutChart'
import { MonthlyBars } from '../../components/charts/MonthlyBars'
import { CategoryBreakdown } from './CategoryBreakdown'
import { DailySpending } from './DailySpending'
import { Celi } from '../../components/ui/Celi'
import { ChipIcon } from '../../components/ui/CategoryIcon'
import { Money } from '../../components/ui/Money'
import { generateMonthlyInsight } from '../../lib/insights'
import { formatRupiah, formatRupiahCompact, monthKey } from '../../lib/format'
import { monthLabel, monthShortLabel, shiftMonth } from '../../lib/period'
import {
  filterByMonth,
  expenseSplit,
  percentChange,
  sumByType,
  totalsByCategory,
} from '../../lib/stats'

type Tab = 'summary' | 'compare'

export function AnalyticsPage() {
  const [month, setMonth] = useState(monthKey())
  const [tab, setTab] = useState<Tab>('summary')

  const { transactions, regular: monthTx, loading, error, categoryMap, separate, income, expense } = useAnalytics(month)
  const prevKey = shiftMonth(month, -1)
  const prevTx = useMemo(() => filterByMonth(transactions, prevKey), [transactions, prevKey])

  const net = income - expense

  const expenseRows = useMemo(() => totalsByCategory(monthTx, categoryMap, 'expense'), [monthTx, categoryMap])
  const incomeRows = useMemo(() => totalsByCategory(monthTx, categoryMap, 'income'), [monthTx, categoryMap])
  const split = useMemo(() => expenseSplit(monthTx, categoryMap), [monthTx, categoryMap])

  const bars = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((k) => {
      const tx = filterByMonth(transactions, k)
      return {
        key: k,
        label: monthShortLabel(k),
        income: sumByType(tx, 'income'),
        expense: sumByType(tx, 'expense'),
        highlight: k === month,
      }
    })
  }, [transactions, month])

  const compareRows = useMemo(() => {
    const cur = totalsByCategory(monthTx, categoryMap, 'expense')
    const prev = new Map(totalsByCategory(prevTx, categoryMap, 'expense').map((r) => [r.categoryId, r.total]))
    const ids = new Set([...cur.map((r) => r.categoryId), ...prev.keys()])
    return Array.from(ids)
      .map((id) => {
        const c = categoryMap.get(id)
        const now = cur.find((r) => r.categoryId === id)?.total ?? 0
        const before = prev.get(id) ?? 0
        return { id, name: c?.name ?? 'Tanpa kategori', icon: c?.icon ?? '❔', now, before, change: percentChange(now, before) }
      })
      .sort((a, b) => b.now + b.before - (a.now + a.before))
  }, [monthTx, prevTx, categoryMap])

  const prevExpense = sumByType(prevTx, 'expense')
  const expenseChange = percentChange(expense, prevExpense)

  const insight = useMemo(
    () => generateMonthlyInsight({ income, expense, split, separate, topExpense: expenseRows, expenseChangePct: expenseChange }),
    [income, expense, split, separate, expenseRows, expenseChange]
  )

  // ---- Tampilan ----
  const pct1 = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const flow = income + expense
  const savingsPct = income > 0 ? Math.round((net / income) * 100) : null
  const allocation = [
    { label: 'Kebutuhan', value: split.needs, color: 'bg-needs' },
    { label: 'Keinginan', value: split.wants, color: 'bg-wants' },
    { label: 'Sosial & Keluarga', value: split.social, color: 'bg-expense' },
    { label: 'Cicilan belanja', value: split.installments, color: 'bg-sky-400' },
    { label: 'Tanpa kelompok', value: split.other, color: 'bg-text-faint' },
  ].filter(r => r.value > 0)
  const movements = ([
    ['Tabungan & Investasi', -separate.savings],
    ['Utang diterima', separate.borrowed],
    ['Utang dibayar', -separate.repaid],
    ['Piutang diberikan', -separate.lent],
    ['Piutang kembali', separate.received],
  ] as [string, number][]).filter(([,v]) => v !== 0)
  const cashFlow = movements.reduce((total, [,v]) => total + v, net)

  const EMOJI_TAIL = /[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u
  const EMOJI_HEAD = /^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u
  const BULLET_ICON: Record<string, { Icon: typeof Check; chip: string }> = {
    '⚠': { Icon: TriangleAlert, chip: 'bg-warn-soft text-warn-text' },
    '✅': { Icon: Check, chip: 'bg-income-soft text-income' },
    '💡': { Icon: Lightbulb, chip: 'bg-brand-soft text-brand-ink' },
    '📈': { Icon: TrendingUp, chip: 'bg-warn-soft text-warn-text' },
    '📉': { Icon: TrendingDown, chip: 'bg-income-soft text-income' },
  }
  const chipBox = 'w-8 h-8 rounded-lg flex items-center justify-center shrink-0'

  return (
    <div className="px-5 pt-5 pb-6">
      <div className="flex items-center justify-between mb-4 gap-3 max-[360px]:flex-wrap">
        <h1 className="text-[28px] font-bold">Ikhtisar</h1>
        <div className="flex items-center gap-1 max-[360px]:w-full max-[360px]:justify-between">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-2 text-text" aria-label="Bulan sebelumnya">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold min-w-28 text-center">{monthLabel(month)}</span>
          <button
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={month >= monthKey()}
            className="p-2 text-text disabled:opacity-30"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex bg-surface border-2 border-border rounded-full p-1 mb-4 card-shadow">
        {(['summary', 'compare'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-full text-[15px] font-bold ${tab === t ? 'bg-brand text-white' : 'text-text-muted'}`}
          >
            {t === 'summary' ? 'Ringkasan' : 'Bandingkan'}
          </button>
        ))}
      </div>

      {error ? <p className="text-expense">{error}</p> : loading ? (
        <p className="text-text-muted text-sm text-center py-10">Memuat...</p>
      ) : tab === 'summary' ? (
        <div className="flex flex-col gap-4">
          {insight && (
            <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
              <div className="flex items-center gap-3 mb-4">
                <Celi mood={net < 0 ? 'worried' : 'proud'} size={72} className="shrink-0" />
                <h2 className="font-bold text-[22px] leading-tight">{insight.headline.replace(EMOJI_TAIL, '')}</h2>
              </div>
              <div className="flex flex-col gap-3.5">
                {insight.paragraph && (
                  <InsightRow
                    chip={
                      <span className={`${chipBox} ${net >= 0 ? 'bg-income-soft text-income' : 'bg-warn-soft text-warn-text'}`}>
                        {net >= 0 ? <Check className="w-4 h-4" /> : <TriangleAlert className="w-4 h-4" />}
                      </span>
                    }
                  >
                    {insight.paragraph}
                  </InsightRow>
                )}
                {insight.bullets.map((b, i) => {
                  const lead = (b.match(EMOJI_HEAD)?.[0] ?? '').replace(/[\s\uFE0F]/g, '')
                  const spec = BULLET_ICON[lead] ?? BULLET_ICON['💡']
                  return (
                    <InsightRow
                      key={i}
                      chip={
                        <span className={`${chipBox} ${spec.chip}`}>
                          <spec.Icon className="w-4 h-4" />
                        </span>
                      }
                    >
                      {b.replace(EMOJI_HEAD, '')}
                    </InsightRow>
                  )
                })}
              </div>
            </div>
          )}

          <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
            <p className="text-sm text-text-muted mb-1">Selisih pemasukan dan pengeluaran</p>
            <div className={`mb-4 ${net >= 0 ? 'text-income' : 'text-expense'}`}>
              <Money value={net} size={34} showPlus />
            </div>
            <div className="flex items-center gap-4 max-[380px]:flex-col">
              <DonutChart
                size={150}
                thickness={22}
                segments={[
                  { value: income, color: 'var(--color-income)', label: 'Pemasukan' },
                  { value: expense, color: 'var(--color-expense)', label: 'Pengeluaran' },
                ]}
                center={
                  <>
                    <span className="text-xs text-text-muted">{net < 0 ? 'Defisit' : 'Sisa'}</span>
                    <span className="font-num font-bold text-2xl">
                      {savingsPct === null ? '–' : `${Math.abs(savingsPct)}%`}
                    </span>
                  </>
                }
              />
              <div className="flex flex-col gap-4 min-w-0 flex-1 max-[380px]:flex-row">
                <Legend dot="bg-income" label="Masuk" value={income} pct={flow > 0 ? (income / flow) * 100 : 0} />
                <Legend dot="bg-expense" label="Keluar" value={expense} pct={flow > 0 ? (expense / flow) * 100 : 0} />
              </div>
            </div>
          </div>

          {movements.length > 0 && (
            <section className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
              <h2 className="font-bold text-lg">Pergerakan saldo lainnya</h2>
              <p className="text-sm text-text-muted mt-1 mb-3">Transaksi ini dihitung terpisah dari pemasukan dan pengeluaran.</p>
              {movements.map(([label, value]) => (
                <div key={label} className="flex justify-between items-center gap-x-2 flex-wrap py-1.5 text-sm">
                  <span>{label}</span>
                  <span className={'font-num font-bold ' + (value > 0 ? 'text-income' : 'text-expense')}>
                    {value > 0 ? '+' : ''}{formatRupiah(value)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between gap-2 flex-wrap border-t-2 border-dotted border-line pt-3 mt-2 font-bold">
                <span>Arus kas di Beranda</span><span className="font-num">{formatRupiah(cashFlow)}</span>
              </div>
            </section>
          )}

          <section className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
            <h2 className="font-bold text-lg mb-4">Kelompok pengeluaran</h2>
            {!split.total ? <p className="text-sm text-text-muted">Belum ada pengeluaran bulan ini.</p> : (
              <>
                <div className="flex h-4 rounded-full overflow-hidden gap-0.5 border-2 border-border bg-surface mb-3">
                  {allocation.map(r => <div key={r.label} className={r.color} style={{ flex: r.value }} />)}
                </div>
                {allocation.map(r => (
                  <div key={r.label} className="flex items-center gap-x-2 flex-wrap py-1.5 text-sm max-[380px]:grid max-[380px]:grid-cols-[auto_1fr_auto]">
                    <span className={'w-2.5 h-2.5 rounded-full ' + r.color} />
                    <span className="mr-auto">{r.label}</span>
                    <span className="font-num font-bold">{formatRupiah(r.value)}</span>
                    <span className="text-xs text-text-muted text-right w-12 max-[380px]:col-start-3 max-[380px]:justify-self-end">{pct1(100 * r.value / split.total)}%</span>
                  </div>
                ))}
              </>
            )}
          </section>

          <DailySpending monthTx={monthTx} month={month} categoryMap={categoryMap} />

          <CategoryBreakdown title="Pengeluaran teratas" rows={expenseRows} emptyText="Belum ada pengeluaran bulan ini." />
          <CategoryBreakdown title="Sumber pemasukan" rows={incomeRows} emptyText="Belum ada pemasukan bulan ini." tone="income" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
            <p className="text-sm text-text-muted mb-1">Pengeluaran {monthLabel(month)}</p>
            <div className="mb-3">
              <Money value={expense} size={34} />
            </div>
            {expenseChange === null ? (
              <div className="flex items-center gap-3 bg-brand-tint rounded-2xl px-4 py-3">
                <Celi mood="smile" size={40} className="shrink-0" />
                <p className="text-sm">Tidak ada data bulan sebelumnya untuk dibandingkan</p>
              </div>
            ) : (
              <div
                className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${
                  expenseChange <= 0 ? 'bg-income-soft text-income' : 'bg-expense-soft text-expense'
                }`}
              >
                {expenseChange <= 0 ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
                {Math.abs(expenseChange).toFixed(1)}% vs {monthLabel(prevKey)}
              </div>
            )}
          </div>

          <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
            <h2 className="font-bold text-lg mb-4">6 bulan terakhir</h2>
            <MonthlyBars data={bars} />
            <div className="flex gap-5 text-xs text-text-muted mt-4">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-income" />Pemasukan</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-expense" />Pengeluaran</span>
            </div>
          </div>

          <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
            <h2 className="font-bold text-lg mb-2">Per kategori</h2>
            {compareRows.length === 0 ? (
              <p className="text-sm text-text-muted">Belum ada pengeluaran di dua bulan ini.</p>
            ) : (
              <div className="flex flex-col">
                {compareRows.map((r, i) => (
                  <div key={r.id} className={`flex items-center gap-3 py-3 ${i > 0 ? 'border-t-2 border-dotted border-line' : ''}`}>
                    <ChipIcon icon={r.icon} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[15px] truncate">{r.name}</p>
                      <p className="text-xs text-text-muted nowrap-nums truncate">
                        {formatRupiahCompact(r.before)} → <span className="font-bold text-text">{formatRupiahCompact(r.now)}</span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full nowrap-nums shrink-0 ${
                        r.change === null
                          ? 'bg-brand-soft text-brand-ink'
                          : r.change <= 0
                            ? 'bg-income-soft text-income'
                            : 'bg-expense-soft text-expense'
                      }`}
                    >
                      {r.change === null ? (r.now > 0 ? 'baru' : '-') : `${r.change > 0 ? '+' : ''}${r.change.toFixed(0)}%`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Legend({ dot, label, value, pct }: { dot: string; label: string; value: number; pct: number }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-sm text-text-muted">
        <span className={`w-2.5 h-2.5 rounded-full ${dot}`} /> {label}
      </p>
      <p className="font-num font-bold text-[19px] truncate">{formatRupiahCompact(value)}</p>
      <p className="text-xs text-text-muted nowrap-nums">
        {pct.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% dari total arus
      </p>
    </div>
  )
}

function InsightRow({ chip, children }: { chip: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 items-start">
      {chip}
      <p className="text-[14px] leading-snug flex-1 pt-1">{children}</p>
    </div>
  )
}
