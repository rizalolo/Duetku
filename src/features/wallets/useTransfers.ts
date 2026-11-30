import { useMemo } from 'react'
import { useUserCollection, useFirestoreActions } from '../../lib/firestore'
import type { Transfer } from '../../types'

export function useTransfers() {
  const { data, loading, error } = useUserCollection<Transfer>('transfers')
  const { add, remove } = useFirestoreActions('transfers')

  // Terbaru (menurut tanggal transfer) di atas
  const transfers = useMemo(() => [...data].sort((a, b) => b.date - a.date), [data])

  function addTransfer(payload: Omit<Transfer, 'id' | 'createdAt'>) {
    return add({ ...payload, createdAt: Date.now() })
  }

  function deleteTransfer(id: string) {
    return remove(id)
  }

  return { transfers, loading, error, addTransfer, deleteTransfer }
}
