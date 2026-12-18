import { parseRupiah, errorMessage } from '../../lib/finance'
import { useState, type FormEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { formatRupiah, toLocalInputValue } from '../../lib/format'
import type { Transfer, WalletWithBalance } from '../../types'

interface TransferSheetProps {
  open: boolean
  onClose: () => void
  wallets: WalletWithBalance[]
  onSubmit: (payload: Omit<Transfer, 'id' | 'createdAt'>, from: WalletWithBalance) => Promise<unknown>
}

const fieldBase =
  'w-full bg-surface-raised border-2 border-border rounded-2xl px-3.5 py-3 outline-none focus:border-brand text-sm'

export function TransferSheet({ open, onClose, wallets, onSubmit }: TransferSheetProps) {
  const [fromId, setFromId] = useState(wallets[0]?.id ?? '')
  const [toId, setToId] = useState(wallets[1]?.id ?? '')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [dateStr, setDateStr] = useState(() => toLocalInputValue(Date.now()))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const from = wallets.find((w) => w.id === fromId)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = parseRupiah(amount)
    if (!from || !wallets.some(w => w.id === toId)) return setError('Pilih dompet asal dan tujuan')
    if (fromId === toId) return setError('Dompet asal dan tujuan tidak boleh sama')
    if (!parsed || parsed <= 0) return setError('Jumlah harus lebih dari 0')
    if (from && parsed > from.balance) {
      return setError(`Saldo ${from.name} tidak cukup (tersisa ${formatRupiah(from.balance)})`)
    }
    const date = new Date(dateStr).getTime()
    if (Number.isNaN(date)) return setError('Tanggal & jam tidak valid')

    setSaving(true)
    setError(null)
    try {
      await onSubmit({ fromWalletId: fromId, toWalletId: toId, amount: parsed, note: note.trim(), date }, from)
      onClose()
    } catch (err) {
      console.error(err)
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const walletSelect = (value: string, onChange: (v: string) => void) => (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldBase} appearance-none pr-9 truncate`}>
        {wallets.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <ChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  )

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Transfer Antar Dompet"
      footer={
        <Button type="submit" form="transfer-form" disabled={saving} className="w-full">
          {saving ? 'Menyimpan...' : 'Transfer'}
        </Button>
      }
    >
      <form id="transfer-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className="text-sm text-text-muted mb-1.5 block">Dari</label>
            {walletSelect(fromId, setFromId)}
          </div>
          <div className="min-w-0">
            <label className="text-sm text-text-muted mb-1.5 block">Ke</label>
            {walletSelect(toId, setToId)}
          </div>
        </div>
        {from && <p className="text-xs text-text-muted -mt-2">Saldo {from.name}: <span className="nowrap-nums">{formatRupiah(from.balance)}</span></p>}

        <div className="flex items-baseline gap-2 bg-surface-raised border-2 border-border rounded-[20px] px-5 py-4 focus-within:border-brand">
          <span className="font-num text-xl font-semibold text-text-muted">Rp</span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="numeric"
            placeholder="0"
            aria-label="Jumlah transfer"
            className="flex-1 min-w-0 bg-transparent outline-none font-num text-4xl font-bold placeholder:text-text-faint"
          />
        </div>

        <div>
          <label className="text-sm text-text-muted mb-1.5 block">Tanggal & Jam</label>
          <input type="datetime-local" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className={`${fieldBase} min-w-0`} />
        </div>

        <div>
          <label className="text-sm text-text-muted mb-1.5 block">Catatan (opsional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: top up GoPay" className={fieldBase} />
        </div>

        <p className="text-xs text-text-muted">
          Transfer hanya memindahkan saldo. Tidak dihitung sebagai pemasukan/pengeluaran. Biaya admin (kalau ada) catat sebagai pengeluaran biasa.
        </p>
        {error && <p className="text-expense text-sm">{error}</p>}
      </form>
    </Sheet>
  )
}
