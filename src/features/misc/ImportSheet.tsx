import { useRef, useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { useCategories } from '../categories/useCategories'
import { useWallets } from '../wallets/useWallets'
import { useTransactions } from '../transactions/useTransactions'
import { readTransactionSheet, parseImportRows, type ImportResult } from '../../lib/importExcel'

interface ImportSheetProps {
  onClose: () => void
}

export function ImportSheet({ onClose }: ImportSheetProps) {
  const { categories, loading: l1, error: e1 } = useCategories()
  const { wallets, loading: l2, error: e2 } = useWallets()
  const { addTransaction, transactions, loading: l3, error: e3 } = useTransactions()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [fileName, setFileName] = useState<string | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setFileName(file.name)
    setParsing(true)
    setError(null)
    setResult(null)
    setDone(null)
    try {
      const rows = await readTransactionSheet(await file.arrayBuffer())
      setResult(parseImportRows(rows, categories, wallets, transactions))
    } catch (err) {
      console.error(err)
      setError('Gagal membaca file. Periksa file dan pastikan ada sheet Transaksi.')
    } finally {
      setParsing(false)
    }
  }

  async function handleImport() {
    if (importing || !result || result.valid.length === 0) return
    setImporting(true)
    setError(null)
    let saved = 0
    try {
      for (const tx of result.valid) {
        await addTransaction(tx)
        saved++
      }
      setDone(result.valid.length)
    } catch (err) {
      console.error(err)
      setResult({ ...result, valid: result.valid.slice(saved) })
      setError(`${saved} transaksi tersimpan pada percobaan ini. Periksa koneksi, lalu lanjutkan impor sisanya.`)
    } finally {
      setImporting(false)
    }
  }

  return (
    <Sheet open onClose={() => { if (!importing) onClose() }} title="Impor dari Excel">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-text-muted">
          File .xlsx dengan kolom Tanggal, Jam, Tipe, Kategori, Dompet, Jumlah, Deskripsi — format
          yang sama seperti hasil "Ekspor ke Excel". Nama kategori & dompet harus sama persis
          dengan yang ada di aplikasi. Hanya sheet Transaksi yang dibaca. Pembayaran dan
          pencairan pinjaman otomatis dilewati. Transaksi dengan tipe, nominal, menit,
          kategori, dompet dan deskripsi yang sama dengan data tersimpan juga dilewati.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            e.target.value = ''
          }}
        />
        <button
          type="button"
          disabled={importing || parsing || l1 || l2 || l3 || !!(e1 || e2 || e3)}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-border rounded-xl py-6 text-sm text-text-muted"
        >
          {fileName ?? 'Ketuk untuk pilih file .xlsx'}
        </button>

        {(e1 || e2 || e3) && <p className="text-expense text-sm">Data belum bisa dimuat.</p>}
        {parsing && <p className="text-sm text-text-muted">Membaca file...</p>}

        {result && done === null && (
          <div className="flex flex-col gap-3">
            <div className="flex gap-4 text-sm">
              <span className="text-income">{result.valid.length} baris siap diimpor</span>
              {result.errors.length > 0 && (
                <span className="text-expense">{result.errors.length} baris dilewati</span>
              )}
            </div>
            {result.errors.length > 0 && (
              <div className="bg-surface-raised border-2 border-border rounded-xl p-3 max-h-40 overflow-y-auto">
                {result.errors.map((e, i) => (
                  <p key={i} className="text-xs text-text-muted">
                    Baris {e.row}: {e.reason}
                  </p>
                ))}
              </div>
            )}
            {result.valid.length > 0 && (
              <Button onClick={handleImport} disabled={importing} className="w-full">
                {importing ? 'Mengimpor...' : `Impor ${result.valid.length} transaksi`}
              </Button>
            )}
          </div>
        )}

        {done !== null && <p className="text-income text-sm">{done} transaksi berhasil diimpor.</p>}
        {error && <p className="text-expense text-sm">{error}</p>}
      </div>
    </Sheet>
  )
}
