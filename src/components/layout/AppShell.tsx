import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { House, Wallet, ChartPie, ChartNoAxesColumn, Plus } from 'lucide-react'
import { useTransactions } from '../../features/transactions/useTransactions'
import { useWallets } from '../../features/wallets/useWallets'
import { useSeedCategories } from '../../features/categories/useSeedCategories'
import { TransactionFormSheet } from '../../features/transactions/TransactionFormSheet'

const leftItems = [
  { to: '/', label: 'Beranda', icon: House, end: true },
  { to: '/akun', label: 'Akun', icon: Wallet, end: false },
]
const rightItems = [
  { to: '/ikhtisar', label: 'Ikhtisar', icon: ChartPie, end: false },
  { to: '/anggaran', label: 'Anggaran', icon: ChartNoAxesColumn, end: false },
]

function Tab({ to, label, icon: Icon, end }: (typeof leftItems)[number]) {
  return (
    <NavLink to={to} end={end} className="flex justify-center">
      {({ isActive }) => (
        <span
          className={`flex flex-col items-center gap-0.5 text-[11px] ${
            isActive ? 'text-text font-bold' : 'text-text-muted font-semibold'
          }`}
        >
          <span
            className={`flex items-center justify-center w-12 h-7 rounded-full border-2 ${
              isActive ? 'bg-accent text-on-accent border-border' : 'border-transparent'
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={2.2} />
          </span>
          {label}
        </span>
      )}
    </NavLink>
  )
}

export function AppShell() {
  useSeedCategories()
  const { addTransaction } = useTransactions()
  const { wallets, loading, error } = useWallets()
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 pb-32 safe-top mx-auto w-full max-w-2xl">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-surface border-t-2 border-border safe-bottom z-40">
        <div className="max-w-lg mx-auto grid grid-cols-5 items-end px-2 pt-2 pb-2">
          {leftItems.map((i) => (
            <Tab key={i.to} {...i} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => setAddOpen(true)}
              disabled={loading || !!error || wallets.length === 0}
              aria-label="Tambah transaksi"
              className="-mt-9 w-16 h-16 rounded-full bg-accent text-on-accent border-2 border-border shadow-[0_3px_0_var(--color-ol)] flex items-center justify-center active:translate-y-[2px] active:shadow-none disabled:opacity-40"
            >
              <Plus className="w-8 h-8" strokeWidth={2.8} />
            </button>
          </div>
          {rightItems.map((i) => (
            <Tab key={i.to} {...i} />
          ))}
        </div>
      </nav>

      {addOpen && (
        <TransactionFormSheet
          open
          onClose={() => setAddOpen(false)}
          onSubmit={async (payload) => {
            await addTransaction(payload)
          }}
        />
      )}
    </div>
  )
}
