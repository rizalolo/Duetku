import { useMemo } from 'react'
import { useUserCollection, useFirestoreActions } from '../../lib/firestore'
import { useLedger } from '../../lib/useLedger'
import { walletTotals } from '../../lib/finance'
import type { Wallet, Transaction, Transfer } from '../../types'

export function useWallets() {
  const w = useUserCollection<Wallet>('wallets')
  const t = useUserCollection<Transaction>('transactions')
  const x = useUserCollection<Transfer>('transfers')
  const { add, remove } = useFirestoreActions('wallets')
  const { editWallet } = useLedger()
  const wallets = useMemo(() => w.data.map(wallet => walletTotals(wallet, t.data, x.data)), [w.data, t.data, x.data])
  return {
    wallets,
    loading: w.loading || t.loading || x.loading,
    error: w.error || t.error || x.error,
    addWallet: (payload: Omit<Wallet, 'id' | 'createdAt'>) => add({ ...payload, createdAt: Date.now() }),
    updateWallet: editWallet,
    deleteWallet: remove,
  }
}
