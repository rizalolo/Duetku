import { useMemo } from 'react'
import { useUserCollection } from '../../lib/firestore'
import { useLedger } from '../../lib/useLedger'
import type { Transfer } from '../../types'

export function useTransfers() {
  const { data, loading, error } = useUserCollection<Transfer>('transfers')
  const { transfer, cancelTransfer } = useLedger()
  const transfers = useMemo(() => [...data].sort((a, b) => b.date - a.date), [data])
  return { transfers, loading, error, addTransfer: transfer, deleteTransfer: cancelTransfer }
}
