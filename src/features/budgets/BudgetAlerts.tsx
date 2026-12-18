import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { budgetStatus, useBudgets } from './useBudgets'
import { Celi } from '../../components/ui/Celi'

const NUMBER_WORDS = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan']

/** Kartu peringatan di Beranda untuk anggaran yang hampir/sudah melewati limit bulan ini. */
export function BudgetAlerts() {
  const { budgets, daysLeft, loading, error } = useBudgets()
  const alerts = budgets
    .filter((b) => b.limitAmount > 0 && budgetStatus(b.percentage) !== 'ok')
    .sort((a, b) => b.percentage - a.percentage)

  if (loading || error || alerts.length === 0) return null

  const over = alerts.filter((b) => budgetStatus(b.percentage) === 'over').length
  const n = alerts.length
  const count = n < 10 ? NUMBER_WORDS[n] : String(n)
  const title =
    over === n ? `${count} anggaran melewati limit` : over === 0 ? `${count} anggaran hampir habis` : `${count} anggaran perlu perhatian`

  return (
    <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5 mb-6">
      <div className="flex items-center gap-3 mb-4">
        <Celi mood="worried" size={64} />
        <div className="min-w-0">
          <h2 className="font-bold text-lg leading-tight">{title}</h2>
          <p className="text-sm text-text-muted">
            {daysLeft > 0 ? `Masih ada ${daysLeft} hari di bulan ini.` : 'Ini hari terakhir bulan ini.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {alerts.map((b) => {
          const isOver = budgetStatus(b.percentage) === 'over'
          return (
            <div key={b.id}>
              <div className="flex items-end justify-between gap-3 mb-1.5">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{b.name}</p>
                  <p className="text-xs text-text-muted nowrap-nums truncate">
                    {b.remaining >= 0
                      ? `Sisa Rp ${Math.round(b.remaining).toLocaleString('id-ID')}`
                      : `Lebih Rp ${Math.round(-b.remaining).toLocaleString('id-ID')}`}
                  </p>
                </div>
                <span className={`font-num font-bold text-2xl ${isOver ? 'text-expense' : 'text-warn-text'}`}>
                  {Math.round(b.percentage)}%
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-warn-soft border-2 border-border overflow-hidden">
                <div
                  className={`h-full rounded-full ${isOver ? 'bg-expense' : 'bg-warn'}`}
                  style={{ width: `${Math.min(100, b.percentage)}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <Link to="/anggaran" className="mt-4 flex items-center justify-end gap-1.5 text-brand-ink font-bold text-sm">
        Atur anggaran <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  )
}
