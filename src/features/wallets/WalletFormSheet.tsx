import { parseRupiah, errorMessage } from '../../lib/finance'
import { useState, type FormEvent } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { IconGlyph } from '../../components/ui/CategoryIcon'
import type { Wallet, WalletWithBalance } from '../../types'

const ICON_OPTIONS = ['💵', '🏦', '💳', '👛', '🐷', '📱']

interface WalletFormSheetProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: { name: string; icon: string; initialBalance: number }) => Promise<void>
  // Saat edit, dompet yang dikirim membawa `balance` (saldo saat ini)
  initial?: Wallet | WalletWithBalance
}

export function WalletFormSheet({ open, onClose, onSubmit, initial }: WalletFormSheetProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [icon, setIcon] = useState(initial?.icon ?? ICON_OPTIONS[0])
  // Saat edit: isi field dengan SALDO SAAT INI (yang tampil di kartu dompet),
  // bukan saldo awal, supaya angka yang diketik = angka yang user lihat.
  const currentBalance = initial && 'balance' in initial ? initial.balance : null
  const [balance, setBalance] = useState(
    currentBalance !== null ? String(currentBalance) : initial ? String(initial.initialBalance) : ''
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama dompet wajib diisi')
      return
    }
    // Saat edit, minus diizinkan karena saldo saat ini bisa negatif
    const parsedBalance = !initial && !balance.trim() ? 0 : parseRupiah(balance, currentBalance !== null)
    if (!Number.isSafeInteger(parsedBalance)) return setError('Isi saldo dalam rupiah bulat. Ketik 0 untuk mengosongkan saldo.')
    // Saldo saat ini = saldo awal + (pemasukan - pengeluaran + transfer).
    // Jadi saldo awal baru = saldo awal lama + selisih target dengan saldo saat ini.
    // Transaksi tidak disentuh sama sekali.
    const initialBalance =
      currentBalance !== null && initial ? initial.initialBalance + (parsedBalance - currentBalance) : parsedBalance
    setSaving(true)
    setError(null)
    try {
      await onSubmit({ name: name.trim(), icon, initialBalance })
      onClose()
    } catch (err) {
      console.error(err)
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={initial ? 'Edit Dompet' : 'Dompet Baru'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="text-sm text-text-muted mb-2 block">Ikon</label>
          <div className="flex gap-2 flex-wrap">
            {ICON_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt}
                onClick={() => setIcon(opt)}
                className={`w-11 h-11 rounded-xl flex items-center justify-center border-2 ${
                  icon === opt ? 'border-brand bg-brand-soft' : 'border-border bg-surface-raised'
                }`}
              >
                <IconGlyph icon={opt} className="w-5 h-5 text-brand-ink" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm text-text-muted mb-2 block">Nama Dompet</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Dompet Utama"
            className="w-full bg-surface-raised border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-sm text-text-muted mb-2 block">
            {currentBalance !== null ? 'Saldo Saat Ini' : 'Saldo Awal'}
          </label>
          <input
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            inputMode={currentBalance !== null ? 'text' : 'numeric'}
            placeholder="0"
            className="w-full bg-surface-raised border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-brand tabular-nums"
          />
          {currentBalance !== null && (
            <p className="text-xs text-text-muted mt-1.5">
              Selisih tercatat di Excel sebagai penyesuaian saldo. Riwayat transaksi tetap sama.
            </p>
          )}
        </div>
        {error && <p className="text-expense text-sm">{error}</p>}
        <Button type="submit" disabled={saving} className="w-full mt-2">
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </form>
    </Sheet>
  )
}
