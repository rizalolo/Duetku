import { useWallets } from '../wallets/useWallets'
import { errorMessage, parseRupiah } from '../../lib/finance'
import { toLocalInputValue } from '../../lib/format'
import type { DebtInput } from '../../lib/ledger'
import { useState, type FormEvent } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import type { Debt, DebtKind } from '../../types'

interface DebtFormSheetProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: DebtInput) => Promise<void>
  initial?: Debt
  defaultKind?: DebtKind
}

function toDateInput(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function DebtFormSheet({ open, onClose, onSubmit, initial, defaultKind }: DebtFormSheetProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [kind, setKind] = useState<DebtKind>(initial?.kind ?? defaultKind ?? 'debt')
  const [total, setTotal] = useState(initial ? String(initial.totalAmount) : '')
  const [due, setDue] = useState(() => toDateInput(initial?.dueDate ?? Date.now() + 30 * 86400000))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const { wallets } = useWallets()
  const [moveCash, setMoveCash] = useState(false)
  const [legacyAsExpense, setLegacyAsExpense] = useState(initial?.legacyAsExpense ?? false)
  const [selected, setSelected] = useState('')
  const walletId = selected || wallets[0]?.id || ''
  const [date, setDate] = useState(() => toLocalInputValue(Date.now()))
  const isDebt = kind === 'debt'
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = parseRupiah(total)
    if (!name.trim()) return setError('Nama wajib diisi')
    if (!parsed || parsed <= 0) return setError('Jumlah harus lebih dari 0')
    if (initial && parsed < initial.paidAmount)
      return setError('Jumlah tidak boleh lebih kecil dari yang sudah dibayar')
    if (moveCash && !wallets.some((w) => w.id === walletId)) return setError('Pilih dompet yang tersedia.')
    if (moveCash && !date) return setError('Isi tanggal uang berpindah.')
    if (!due) return setError('Tenggat waktu wajib diisi')
    setSaving(true)
    setError(null)
    try {
      // Tenggat disimpan di akhir hari agar hari-H belum dihitung terlambat
      const [y, m, d] = due.split('-').map(Number)
      await onSubmit({
        name: name.trim(),
        kind,
        totalAmount: parsed,
        dueDate: new Date(y, m - 1, d, 23, 59).getTime(),
        notes: notes.trim(),
        legacyAsExpense,
        ...(moveCash && { opening: { walletId, date: new Date(date).getTime() } }),
      })
      onClose()
    } catch (err) {
      console.error(err)
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={(initial ? 'Edit ' : 'Catat ') + (isDebt ? 'Utang' : 'Piutang')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex bg-surface-raised border-2 border-border rounded-xl p-1">
          {(['debt', 'receivable'] as const).map((k) => (
            <button
              type="button"
              key={k}
              disabled={!!initial}
              onClick={() => setKind(k)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                kind === k ? 'bg-surface text-text border-2 border-border' : 'text-text-muted'
              }`}
            >
              {k === 'debt' ? 'Utang saya' : 'Piutang saya'}
            </button>
          ))}
        </div>
        <div>
          <label className="text-sm text-text-muted mb-2 block">
            {kind === 'debt' ? 'Berutang kepada' : 'Nama peminjam'}
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={kind === 'debt' ? 'Contoh: Pinjaman dari Budi' : 'Contoh: Dipinjam oleh Budi'}
            className="w-full bg-surface-raised border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-sm text-text-muted mb-2 block">
            {kind === 'debt' ? 'Total utang' : 'Total piutang'}
          </label>
          <div className="flex items-center bg-surface-raised border-2 border-border rounded-xl px-4 py-3 focus-within:border-brand">
            <span className="text-text-muted mr-2">Rp</span>
            <input
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              inputMode="numeric"
              placeholder="0"
              className="flex-1 min-w-0 bg-transparent outline-none tabular-nums"
            />
          </div>
        </div>
        {!initial ? (
          <div className="bg-brand-tint rounded-2xl p-4 space-y-3 text-sm">
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={moveCash}
                onChange={(e) => setMoveCash(e.target.checked)}
                className="size-5 shrink-0 accent-brand"
              />
              {isDebt ? 'Uang masuk ke dompet' : 'Uang keluar dari dompet'}
            </label>
            {moveCash ? (
              <>
                <select
                  aria-label="Dompet pinjaman"
                  value={walletId}
                  onChange={(e) => setSelected(e.target.value)}
                  className="w-full bg-surface border-2 border-border rounded-xl p-3"
                >
                  {!wallets.length && <option value="">Buat dompet di Akun dulu</option>}
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <label className="block">
                  Tanggal &amp; jam
                  <input
                    type="datetime-local"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-w-0 bg-surface border-2 border-border rounded-xl p-3 mt-1"
                  />
                </label>
                <p className="text-text-muted">
                  Saldo langsung {isDebt ? 'bertambah' : 'berkurang'}. Pokok dan pelunasannya dipisahkan di
                  Ikhtisar.
                </p>
              </>
            ) : (
              <p className="text-text-muted">
                Saldo tetap.{' '}
                {isDebt
                  ? 'Setiap pembayaran dihitung sebagai pengeluaran. Pilih ini untuk paylater atau belanja yang belum dicatat.'
                  : 'Saat dibayar, uang masuk sebagai pengembalian piutang.'}
              </p>
            )}
          </div>
        ) : initial.cashMoved == null && isDebt ? (
          <label className="flex items-start gap-2 text-sm bg-brand-tint rounded-xl p-3">
            <input
              type="checkbox"
              checked={legacyAsExpense}
              onChange={(e) => setLegacyAsExpense(e.target.checked)}
              className="size-5 shrink-0 accent-brand"
            />
            Hitung pembayaran berikutnya dan pembayaran lama yang baru dihubungkan sebagai pengeluaran (paylater).
          </label>
        ) : initial.openingId ? (
          <p className="text-sm text-text-muted">
            Mengubah total juga menyesuaikan transaksi awal dan saldo dompet.
          </p>
        ) : null}
        <div>
          <label className="text-sm text-text-muted mb-2 block">Tenggat bayar</label>
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="w-full bg-surface-raised border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-sm text-text-muted mb-2 block">Catatan (opsional)</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-surface-raised border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-brand"
          />
        </div>
        {error && <p className="text-expense text-sm">{error}</p>}
        <Button type="submit" disabled={saving} className="w-full mt-2">
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </form>
    </Sheet>
  )
}
