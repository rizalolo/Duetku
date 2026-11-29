import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupiahCompact } from '../../lib/format'
import type { MonthTotal } from '../../features/analytics/useAnalytics'

export function MonthCompareChart({ data }: { data: MonthTotal[] }) {
  return (
    <div className="w-full h-44">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2}>
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--color-brand-tint)' }}
            contentStyle={{
              background: 'var(--color-surface)',
              border: '2px solid var(--color-border)',
              borderRadius: 12,
              fontSize: 12,
            }}
            formatter={(value) => formatRupiahCompact(Number(value))}
            labelStyle={{ color: 'var(--color-text)' }}
          />
          <Bar dataKey="income" fill="var(--color-income)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="expense" fill="var(--color-expense)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
