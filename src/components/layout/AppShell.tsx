import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { House, Wallet, ChartPie, ChartNoAxesColumn, Plus } from 'lucide-react'
import { useTransactions } from '../../features/transactions/useTransactions'
import { useWallets } from '../../features/wallets/useWallets'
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
          className={`flex flex-col items-center gap-0.5 px-3.5 py-1.5 rounded-2xl text-[11px] ${
            isActive ? 'bg-brand-soft text-brand font-bold' : 'text-text-muted font-medium'
          }`}
        >
          <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.9} />
          {label}
        </span>
      )}
    </NavLink>
  )
}

export function AppShell() {
  const { addTransaction } = useTransactions()
  const { wallets } = useWallets()
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 pb-32 safe-top">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-surface border-t border-border safe-bottom z-40">
        <div className="max-w-lg mx-auto grid grid-cols-5 items-end px-2 pt-2 pb-2">
          {leftItems.map((i) => (
            <Tab key={i.to} {...i} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => setAddOpen(true)}
              disabled={wallets.length === 0}
              aria-label="Tambah transaksi"
              className="-mt-9 w-16 h-16 rounded-full bg-brand text-white flex items-center justify-center ring-[6px] ring-surface shadow-[0_10px_24px_-6px_var(--color-brand)] disabled:opacity-40"
            >
              <Plus className="w-8 h-8" strokeWidth={2.4} />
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
