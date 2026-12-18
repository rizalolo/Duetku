import { useUserCollection } from '../../lib/firestore'
import { useLedger } from '../../lib/useLedger'
import type { Debt } from '../../types'

export function isPaid(d: Debt): boolean {
  return d.paidAmount >= d.totalAmount
}

export function useDebts() {
  const { data, loading, error } = useUserCollection<Debt>('debts')
  const { createDebt, changeDebt, payDebt } = useLedger()
  return { debts: data, loading, error, createDebt, changeDebt, payDebt }
}
