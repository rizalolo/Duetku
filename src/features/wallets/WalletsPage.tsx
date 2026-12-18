import { useMemo, useState } from 'react'
import { Plus, Wallet as WalletIcon, Pencil, Trash2, ArrowLeftRight } from 'lucide-react'
import { useWallets } from './useWallets'
import { WalletFormSheet } from './WalletFormSheet'
import { TransferSheet } from './TransferSheet'
import { useTransfers } from './useTransfers'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Celi } from '../../components/ui/Celi'
import { ChipIcon } from '../../components/ui/CategoryIcon'
import { FitRupiah, Money } from '../../components/ui/Money'
import { formatDateTime, formatRupiah } from '../../lib/format'
import type { WalletWithBalance } from '../../types'

const SEGMENT_COLORS = ['#fffdf5', '#f2b93b', '#e8731a', '#bfe3dc', '#ffd2b0', '#c9a27e']
const pct = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 })

export function WalletsPage() {
  const { wallets, loading, error, addWallet, updateWallet, deleteWallet } = useWallets()
  const { transfers, addTransfer, deleteTransfer } = useTransfers()
  const [allTransfers, setAllTransfers] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<WalletWithBalance | null>(null)

  function openCreate() {
    setEditing(null)
    setSheetOpen(true)
  }

  function openEdit(w: WalletWithBalance) {
    setEditing(w)
    setSheetOpen(true)
  }

  async function handleDelete(id: string) {
    if (confirm('Hapus dompet ini? Transaksi yang terkait tidak akan ikut terhapus.')) {
      try { await deleteWallet(id) } catch { alert('Dompet gagal dihapus.') }
    }
  }

  async function handleDeleteTransfer(id: string) {
    if (confirm('Hapus transfer ini? Saldo kedua dompet kembali seperti sebelum transfer.')) {
      try { await deleteTransfer(id) } catch { alert('Transfer gagal dihapus.') }
    }
  }

  const walletName = (id: string) => wallets.find((w) => w.id === id)?.name ?? 'Dompet terhapus'
  const totalBalance = wallets.reduce((s, w) => s + w.balance, 0)

  // Pembagian saldo per dompet (hanya saldo positif yang masuk hitungan porsi)
  const shares = useMemo(() => {
    const positive = wallets.filter((w) => w.balance > 0)
    const total = positive.reduce((s, w) => s + w.balance, 0)
    if (total <= 0) return []
    return positive
      .map((w) => ({ id: w.id, name: w.name, pct: (w.balance / total) * 100 }))
      .sort((a, b) => b.pct - a.pct)
  }, [wallets])

  if (error) return <p className="text-expense p-5">{error}</p>
  const first = shares[0]
  const restPct = shares.slice(1).reduce((s, x) => s + x.pct, 0)
  const second = shares.length === 2 ? shares[1] : null

  return (
    <div className="px-5 pt-5">
      <h1 className="text-[28px] font-bold mb-1">Akun</h1>

      <div className="relative mt-12 mb-5">
        <Celi mood="smile" size={108} className="absolute -top-[62px] right-3 z-10" />
        <div className="bg-hero text-white rounded-[24px] p-5 border-2 border-border card-shadow">
          <p className="text-sm text-white/85 mb-1">Total Saldo</p>
          <div className="mb-4">
            <Money value={totalBalance} size={40} />
          </div>
          {shares.length > 0 && (
            <>
              <div className="flex h-3 rounded-full overflow-hidden gap-0.5 mb-2 border-2 border-border bg-surface">
                {shares.map((s, i) => (
                  <div
                    key={s.id}
                    className="h-full"
                    style={{ width: `${s.pct}%`, backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-xs font-semibold gap-3">
                <span className="truncate">
                  {first.name} {pct(first.pct)}%
                </span>
                {second ? (
                  <span className="text-accent truncate">
                    {second.name} {pct(second.pct)}%
                  </span>
                ) : shares.length > 2 ? (
                  <span className="text-accent shrink-0">
                    {shares.length - 1} akun lain {pct(restPct)}%
                  </span>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-text-muted text-sm text-center py-10">Memuat...</p>
      ) : wallets.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title="Belum ada dompet"
          description="Buat dompet pertama kamu untuk mulai mencatat transaksi."
          action={<Button onClick={openCreate}>Buat Dompet</Button>}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="flex items-center gap-3 bg-surface border-2 border-border card-shadow rounded-2xl p-4"
            >
              <ChipIcon icon={w.icon} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text-muted truncate">{w.name}</p>
                <div className="@container"><FitRupiah value={w.balance} max={20} /></div>
              </div>
              <button onClick={() => openEdit(w)} className="text-text-muted p-2" aria-label={`Edit ${w.name}`}>
                <Pencil className="w-[18px] h-[18px]" />
              </button>
              <button onClick={() => handleDelete(w.id)} className="text-text-muted p-2" aria-label={`Hapus ${w.name}`}>
                <Trash2 className="w-[18px] h-[18px]" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!loading && wallets.length >= 2 && (
        <Button variant="secondary" onClick={() => setTransferOpen(true)} className="mt-3 w-full">
          <ArrowLeftRight className="w-5 h-5" /> Transfer antar dompet
        </Button>
      )}

      {!loading && wallets.length > 0 && (
        <button
          onClick={openCreate}
          className="mt-3 w-full flex items-center justify-center gap-2 border-2 border-dashed border-border text-text rounded-2xl py-4 font-bold"
        >
          <Plus className="w-5 h-5" /> Tambah akun
        </button>
      )}

      {!loading && transfers.length > 0 && (
        <div className="mt-6 pb-6">
          <h2 className="font-bold text-lg mb-2">Riwayat transfer</h2>
          <div className="flex flex-col bg-surface border-2 border-border card-shadow rounded-[20px] px-3.5">
            {transfers.slice(0, allTransfers ? undefined : 10).map((t, i) => (
              <div key={t.id} className={`flex items-center gap-3 py-3 ${i > 0 ? 'border-t-2 border-dotted border-line' : ''}`}>
                <span className="inline-flex items-center justify-center shrink-0 border-2 border-border w-10 h-10 rounded-full bg-brand-soft text-brand-ink">
                  <ArrowLeftRight className="w-5 h-5" aria-hidden />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[15px] truncate">
                    {walletName(t.fromWalletId)} → {walletName(t.toWalletId)}
                  </p>
                  <p className="text-xs text-text-muted truncate">
                    {formatDateTime(t.date)}
                    {t.note ? ` · ${t.note}` : ''}
                  </p>
                </div>
                <p className="font-num font-bold shrink-0">{formatRupiah(t.amount)}</p>
                <button onClick={() => handleDeleteTransfer(t.id)} className="text-text-muted p-1.5 shrink-0" aria-label="Hapus transfer">
                  <Trash2 className="w-[18px] h-[18px]" />
                </button>
              </div>
            ))}
          </div>
          {transfers.length > 10 && <button className="text-sm text-brand-ink mt-3 w-full font-semibold" onClick={() => setAllTransfers(!allTransfers)}>
            {allTransfers ? 'Tampilkan 10 terbaru' : 'Semua transfer (' + transfers.length + ')'}
          </button>}
        </div>
      )}

      {transferOpen && (
        <TransferSheet open onClose={() => setTransferOpen(false)} wallets={wallets} onSubmit={addTransfer} />
      )}

      {sheetOpen && (
        <WalletFormSheet
          open
          onClose={() => setSheetOpen(false)}
          initial={editing ?? undefined}
          onSubmit={async (payload) => {
            if (editing) {
              await updateWallet(editing, payload)
            } else {
              await addWallet(payload)
            }
          }}
        />
      )}
    </div>
  )
}
