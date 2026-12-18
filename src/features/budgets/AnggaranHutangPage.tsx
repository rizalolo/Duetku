import { useState } from 'react'
import { BudgetsPage } from './BudgetsPage'
import { DebtsPage } from '../debts/DebtsPage'

type Tab = 'anggaran' | 'hutang'

export function AnggaranHutangPage({ defaultTab = 'anggaran' }: { defaultTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(defaultTab)

  return (
    <div className="px-5 pt-5">
      <h1 className="text-[28px] font-bold mb-3">Anggaran</h1>
      <div className="flex bg-surface border-2 border-border rounded-full p-1 mb-4 card-shadow">
        {(['anggaran', 'hutang'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-full text-[15px] font-bold ${
              tab === t ? 'bg-brand text-white' : 'text-text-muted'
            }`}
          >
            {t === 'anggaran' ? 'Anggaran' : 'Utang & Piutang'}
          </button>
        ))}
      </div>
      {tab === 'anggaran' ? <BudgetsPage /> : <DebtsPage />}
    </div>
  )
}
