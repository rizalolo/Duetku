import { useEffect, useState, type FormEvent } from 'react'
import { Mic, Square, ArrowUpRight, ArrowDownLeft, ChevronDown } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { IconGlyph } from '../../components/ui/CategoryIcon'
import { useWallets } from '../wallets/useWallets'
import { useCategories } from '../categories/useCategories'
import { useVoiceInput } from '../../lib/useVoiceInput'
import { parseVoiceTransaction } from '../../lib/parseVoiceTransaction'
import { toLocalInputValue } from '../../lib/format'
import type { Transaction, TransactionType } from '../../types'

interface TransactionFormSheetProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>
  onDelete?: () => Promise<void>
  initial?: Transaction
}

export function TransactionFormSheet({ open, onClose, onSubmit, onDelete, initial }: TransactionFormSheetProps) {
  const { wallets } = useWallets()
  const { categories } = useCategories()

  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense')
  const [walletId, setWalletId] = useState(initial?.walletId ?? '')
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [dateStr, setDateStr] = useState(toLocalInputValue(initial?.date ?? Date.now()))
  const [source, setSource] = useState(initial?.source ?? 'manual')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const voice = useVoiceInput()

  // Default dompet & kategori pertama begitu data siap, kalau belum dipilih
  useEffect(() => {
    if (!walletId && wallets.length > 0) setWalletId(wallets[0].id)
  }, [wallets, walletId])

  const filteredCategories = categories.filter((c) => c.type === type)

  useEffect(() => {
    if (filteredCategories.length > 0 && !filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, categories])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(/\D/g, ''))
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Jumlah harus lebih dari 0')
      return
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dulu')
      return
    }
    if (!categoryId) {
      setError('Pilih kategori terlebih dulu')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        type,
        walletId,
        categoryId,
        amount: parsedAmount,
        description: description.trim(),
        date: new Date(dateStr).getTime(),
        source,
      })
      onClose()
      setAmount('')
      setDescription('')
    } catch (err) {
      console.error(err)
      setError('Gagal menyimpan. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!onDelete) return
    if (!confirm('Hapus transaksi ini?')) return
    setDeleting(true)
    setError(null)
    try {
      await onDelete()
      onClose()
    } catch (err) {
      console.error(err)
      setError('Gagal menghapus. Coba lagi.')
      setDeleting(false)
    }
  }

  function handleVoice() {
    if (voice.listening) {
      voice.stop()
      return
    }
    voice.start((text) => {
      const parsed = parseVoiceTransaction(text)
      setType(parsed.type)
      if (parsed.amount) setAmount(String(parsed.amount))
      setDescription(parsed.description)
      setSource('voice')
    })
  }

  const fieldBase =
    'w-full bg-surface-raised border-2 border-border rounded-2xl px-3.5 py-3 outline-none focus:border-brand text-sm'
  // Kolom tanggal butuh ruang lebih supaya jam tidak kepotong ("30/11/2026, 19.19")
  const fieldDate = fieldBase.replace('px-3.5', 'px-3')

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Transaksi' : 'Transaksi Baru'}
      footer={
        <Button type="submit" form="trx-form" disabled={saving || deleting} className="w-full">
          {saving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      }
    >
      <form id="trx-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Tipe */}
        <div className="flex bg-surface-raised border-2 border-border rounded-2xl p-1">
          {(['expense', 'income'] as const).map((t) => {
            const active = type === t
            const Icon = t === 'expense' ? ArrowUpRight : ArrowDownLeft
            return (
              <button
                type="button"
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[15px] font-semibold transition-colors ${
                  active
                    ? t === 'expense'
                      ? 'bg-expense-soft text-expense'
                      : 'bg-income-soft text-income'
                    : 'text-text-muted'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={2.4} />
                {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </button>
            )
          })}
        </div>

        {/* Jumlah — pertama dan terbesar, mikrofon di sampingnya */}
        <div>
          <div className="flex items-center gap-3 bg-surface-raised border-2 border-border rounded-[20px] pl-5 pr-4 py-4 focus-within:border-brand">
            <div className="flex-1 min-w-0">
              <label className="text-sm text-text-muted block mb-0.5">Jumlah</label>
              <div className="flex items-baseline gap-2">
                <span className="font-num text-xl font-semibold text-text-muted">Rp</span>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="numeric"
                  placeholder="0"
                  autoFocus
                  className="flex-1 min-w-0 bg-transparent outline-none font-num text-4xl font-bold placeholder:text-text-faint"
                />
              </div>
            </div>
            {!initial && voice.supported && (
              <button
                type="button"
                onClick={handleVoice}
                aria-label={voice.listening ? 'Berhenti merekam' : 'Isi dengan suara'}
                className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                  voice.listening ? 'bg-expense-soft text-expense animate-pulse' : 'bg-brand-soft text-brand-ink'
                }`}
              >
                {voice.listening ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}
          </div>
          {!initial && !voice.supported && (
            <p className="text-xs text-text-muted mt-2">
              Input suara belum didukung di browser ini. Coba buka dengan Chrome, Edge, atau Safari.
            </p>
          )}
          {voice.listening && <p className="text-xs text-expense mt-2">Mendengarkan... ketuk untuk berhenti</p>}
          {voice.error && <p className="text-expense text-sm mt-2">{voice.error}</p>}
        </div>

        {/* Tanggal & Dompet — satu baris */}
        <div className="grid grid-cols-[1.35fr_1fr] gap-3">
          <div className="min-w-0">
            <label className="text-sm text-text-muted mb-1.5 block">Tanggal & Jam</label>
            <input
              type="datetime-local"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className={`${fieldDate} min-w-0`}
            />
          </div>
          <div className="min-w-0">
            <label className="text-sm text-text-muted mb-1.5 block">Dompet</label>
            <div className="relative">
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className={`${fieldBase} appearance-none pr-9 truncate`}
              >
                {wallets.length === 0 && <option value="">Belum ada dompet</option>}
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Kategori */}
        <div>
          <label className="text-sm text-text-muted mb-2 block">Kategori</label>
          <div className="grid grid-cols-4 gap-2">
            {filteredCategories.map((c) => {
              const selected = categoryId === c.id
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCategoryId(c.id)}
                  className={`flex flex-col items-center gap-1.5 px-1 py-2.5 rounded-2xl border-2 text-[11.5px] leading-tight min-h-[84px] min-w-0 overflow-hidden ${
                    selected
                      ? 'border-brand bg-brand-soft text-brand-ink font-bold'
                      : 'border-border bg-surface-raised text-text font-medium'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      selected ? 'bg-surface text-brand-ink' : 'bg-brand-soft text-brand-ink'
                    }`}
                  >
                    <IconGlyph icon={c.icon} className="w-[18px] h-[18px]" />
                  </span>
                  <span className="line-clamp-3 w-full min-w-0 text-center [overflow-wrap:anywhere]" title={c.name}>
                    {/* zero-width space setelah "/" supaya "Pribadi/Hiburan" bisa turun baris di garis miring */}
                    {c.name.replace(/\//g, '/\u200b')}
                  </span>
                </button>
              )
            })}
            {filteredCategories.length === 0 && (
              <p className="text-sm text-text-muted col-span-4">Belum ada kategori untuk tipe ini.</p>
            )}
          </div>
        </div>

        <div>
          <label className="text-sm text-text-muted mb-1.5 block">Deskripsi (opsional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: telor sepapan, mie"
            className={fieldBase}
          />
        </div>

        {error && <p className="text-expense text-sm">{error}</p>}
        {initial && onDelete && (
          <Button type="button" variant="danger" disabled={saving || deleting} onClick={handleDelete} className="w-full">
            {deleting ? 'Menghapus...' : 'Hapus Transaksi'}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
