import { formatRupiahCompact } from '../../lib/format'

export interface MonthBar {
  label: string
  income: number
  expense: number
  highlight?: boolean
}

export function MonthlyBars({ data }: { data: MonthBar[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]))
  const H = 130
  return (
    <div className="relative">
      {/* garis bantu putus-putus */}
      <div className="absolute inset-x-0 top-0 flex flex-col justify-between pointer-events-none" style={{ height: H }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-t border-dashed border-border" />
        ))}
      </div>
      <div className="relative flex items-end justify-between gap-2">
        {data.map((d) => (
          <div key={d.label} className="flex-1 flex flex-col items-center gap-2 min-w-0">
            <div className="flex items-end gap-1" style={{ height: H }}>
              <div
                className="w-[14px] rounded-t-md bg-income"
                style={{ height: Math.max(3, (d.income / max) * H), opacity: d.highlight ? 1 : 0.4 }}
                title={`Pemasukan ${formatRupiahCompact(d.income)}`}
              />
              <div
                className="w-[14px] rounded-t-md bg-expense"
                style={{ height: Math.max(3, (d.expense / max) * H), opacity: d.highlight ? 1 : 0.4 }}
                title={`Pengeluaran ${formatRupiahCompact(d.expense)}`}
              />
            </div>
            <span className={`text-xs ${d.highlight ? 'text-text font-bold' : 'text-text-muted'}`}>{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
