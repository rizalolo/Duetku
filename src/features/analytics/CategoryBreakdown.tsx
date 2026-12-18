import { ChipIcon } from '../../components/ui/CategoryIcon'
import { formatRupiah } from '../../lib/format'
import type { CategoryTotal } from '../../lib/stats'

const pct1 = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function CategoryBreakdown({
  title,
  rows,
  emptyText,
  tone = 'expense',
}: {
  title: string
  rows: CategoryTotal[]
  emptyText: string
  tone?: 'expense' | 'income'
}) {
  const barClass = tone === 'income' ? 'bg-income' : 'bg-brand'
  const trackClass = tone === 'income' ? 'bg-income-soft' : 'bg-brand-soft'
  return (
    <div className="bg-surface border-2 border-border card-shadow rounded-[20px] p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-bold text-lg">{title}</h2>
        <span className="text-xs text-text-muted shrink-0">{rows.length} kategori</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-text-muted">{emptyText}</p>
      ) : (
        <div className="flex flex-col">
          {rows.map((r, i) => (
            <div key={r.categoryId} className={`flex items-center gap-3 py-3 ${i > 0 ? 'border-t-2 border-dotted border-line' : ''}`}>
              <ChipIcon icon={r.icon} size="md" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[15px] truncate mb-1.5">{r.name}</p>
                <div className={`h-1.5 rounded-full overflow-hidden ${trackClass}`}>
                  <div className={`h-full rounded-full ${barClass}`} style={{ width: `${r.percentage}%` }} />
                </div>
              </div>
              <div className="text-right shrink-0 max-w-[45%] min-w-0">
                <p className="font-num font-bold text-[15px] truncate">{formatRupiah(r.total)}</p>
                <p className="text-xs text-text-muted nowrap-nums">
                  {r.count} transaksi · {pct1(r.percentage)}%
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
