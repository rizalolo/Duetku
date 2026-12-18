import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { collection, getDocsFromServer } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../auth/useAuth'
import { exportToExcel } from '../../lib/exportExcel'
import type { BalanceAdjustment, Budget, Category, Debt, Transaction, Transfer, Wallet } from '../../types'

export function ExportButton() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleExport() {
    if (busy || !user) return
    const uid = user.uid
    async function load<T>(name: string) {
      const snap = await getDocsFromServer(collection(db, 'users', uid, name))
      return snap.docs.map(d => ({ ...d.data(), id: d.id }) as T)
    }
    setBusy(true)
    setError(null)
    try {
      const [transactions, categories, wallets, budgets, debts, transfers, adjustments] = await Promise.all([
        load<Transaction>('transactions'), load<Category>('categories'), load<Wallet>('wallets'),
        load<Budget>('budgets'), load<Debt>('debts'), load<Transfer>('transfers'),
        load<BalanceAdjustment>('balanceAdjustments'),
      ])
      await exportToExcel({ transactions, categories, wallets, budgets, debts, transfers, adjustments })
    } catch (err) {
      console.error(err)
      setError('Ekspor gagal. Periksa koneksi agar semua data dapat dimuat.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button onClick={handleExport} disabled={busy || !user}
        className="w-full flex items-center gap-3 bg-surface border-2 border-border card-shadow rounded-2xl p-4 disabled:opacity-60 text-left">
        <FileSpreadsheet className="w-5 h-5 text-text-muted" />
        <span className="flex-1 text-sm font-medium">{busy ? 'Menyiapkan file...' : 'Ekspor ke Excel'}</span>
      </button>
      {error && <p className="text-expense text-sm mt-2">{error}</p>}
    </>
  )
}
