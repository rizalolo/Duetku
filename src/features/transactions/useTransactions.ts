import { useUserCollection } from '../../lib/firestore'
import { useLedger } from '../../lib/useLedger'
import type { Transaction } from '../../types'

export function useTransactions() {
  const { data, loading, error } = useUserCollection<Transaction>('transactions')
  const { addEntry, changeEntry } = useLedger()
  return { transactions: data, loading, error, addTransaction: addEntry, changeEntry }
}
