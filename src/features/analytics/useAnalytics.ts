import { useMemo } from 'react'
import { useTransactions } from '../transactions/useTransactions'
import { useCategories } from '../categories/useCategories'
import { monthKey } from '../../lib/format'
import { summarize } from '../../lib/finance'
import { filterByMonth } from '../../lib/stats'

export interface MonthTotal {
  month: string
  label: string
  income: number
  expense: number
}

export function useAnalytics(selectedMonth: string = monthKey()) {
  const tx = useTransactions()
  const cat = useCategories()
  const categoryMap = useMemo(() => new Map(cat.categories.map(c => [c.id, c])), [cat.categories])
  const report = useMemo(() => summarize(filterByMonth(tx.transactions, selectedMonth), categoryMap),
    [tx.transactions, selectedMonth, categoryMap])
  const transactions = useMemo(() => summarize(tx.transactions, categoryMap).regular, [tx.transactions, categoryMap])
  return { loading: tx.loading || cat.loading, error: tx.error || cat.error, categoryMap, transactions, ...report }
}
