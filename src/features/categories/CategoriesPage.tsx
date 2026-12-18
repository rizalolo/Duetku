import { FinanceError, categoryGroup, groupLabel, groups } from '../../lib/finance'
import { duplicateKey } from './duplicates'
import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useCategories } from './useCategories'
import { CategoryFormSheet } from './CategoryFormSheet'
import { findDuplicateGroups } from './duplicates'
import { mergeDuplicateCategories } from './mergeDuplicates'
import { useAuth } from '../auth/useAuth'
import { useTransactions } from '../transactions/useTransactions'
import { Button } from '../../components/ui/Button'
import { ChipIcon } from '../../components/ui/CategoryIcon'
import type { Category } from '../../types'

function Section({
  title,
  items,
  onEdit,
  onDelete,
}: {
  title: string
  items: Category[]
  onEdit: (c: Category) => void
  onDelete: (id: string) => void
}) {
  if (items.length === 0) return null
  return (
    <div className="mb-6">
      <p className="text-sm text-text-muted mb-2">{title}</p>
      <div className="flex flex-col gap-2">
        {items.map((c) => (
          <button
            key={c.id}
            onClick={() => onEdit(c)}
            className="flex items-center gap-3 bg-surface border-2 border-border card-shadow rounded-2xl p-3 text-left"
          >
            <ChipIcon icon={c.icon} size="md" />
            <p className="flex-1 text-sm font-medium truncate">{c.name}</p>
            {['debt', 'receivable'].includes(categoryGroup(c) ?? '') &&
              <span className="text-xs text-text-muted">{c.type === 'income' ? 'Masuk' : 'Keluar'}</span>}
            <span className="text-text-muted p-1.5">
              <Pencil className="w-4 h-4" />
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation()
                onDelete(c.id)
              }}
              className="text-text-muted p-1.5"
            >
              <Trash2 className="w-4 h-4" />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function CategoriesPage() {
  const { categories, deleteCategory, addCategory, updateCategory, loading, error } = useCategories()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const { user } = useAuth()
  const { transactions, loading: txLoading, error: txError } = useTransactions()
  const [merging, setMerging] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const duplicates = findDuplicateGroups(categories)
  if (loading || txLoading || error || txError) return <p className="p-5">{error || txError || 'Memuat...'}</p>

  function openCreate() {
    setEditing(null)
    setSheetOpen(true)
  }

  function openEdit(c: Category) {
    setEditing(c)
    setSheetOpen(true)
  }

  async function handleDelete(id: string) {
    const name = categories.find((c) => c.id === id)?.name ?? 'ini'
    const used = transactions.filter((t) => t.categoryId === id).length
    const message =
      used > 0
        ? `Kategori "${name}" dipakai ${used} transaksi. Kalau dihapus, transaksi itu jadi "Tanpa kategori". Tetap hapus?`
        : `Hapus kategori "${name}"?`
    if (confirm(message)) {
      try { await deleteCategory(id) } catch { setNotice('Gagal menghapus kategori.') }
    }
  }

  async function handleMerge() {
    if (!user) return
    const list = duplicates.map((d) => `• ${d.keeper.name} (${d.extras.length + 1}x)`).join('\n')
    if (!confirm(`Gabungkan kategori dobel ini?\n${list}\n\nTransaksi dan anggaran dipindah ke yang paling lama.`)) return
    setMerging(true)
    setNotice(null)
    try {
      const { removed, moved } = await mergeDuplicateCategories(user.uid)
      setNotice(`${removed} duplikat dihapus, ${moved} transaksi dipindahkan.`)
    } catch (err) {
      console.error(err)
      setNotice('Gagal menggabungkan. Pastikan online, lalu coba lagi.')
    } finally {
      setMerging(false)
    }
  }

  return (
    <div className="px-5 pt-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[28px] font-bold">Kategori</h1>
        <button
          aria-label="Tambah kategori"
          onClick={openCreate}
          className="w-10 h-10 rounded-full bg-brand text-white flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {duplicates.length > 0 && (
        <div className="bg-surface border-2 border-border card-shadow rounded-2xl p-4 mb-6">
          <p className="font-bold mb-1">Ada kategori dobel</p>
          <p className="text-sm text-text-muted mb-3">{duplicates.map((d) => d.keeper.name).join(', ')}</p>
          <Button onClick={handleMerge} disabled={merging} className="w-full">
            {merging ? 'Menggabungkan...' : 'Gabungkan duplikat'}
          </Button>
        </div>
      )}
      {notice && <p className="text-sm text-text-muted mb-4">{notice}</p>}

      {groups.map(g => (
        <Section key={g} title={groupLabel[g]} items={categories.filter(c => categoryGroup(c) === g)}
          onEdit={openEdit} onDelete={handleDelete} />
      ))}
      <Section title="Pemasukan" items={categories.filter(c => c.type === 'income' && !categoryGroup(c))} onEdit={openEdit} onDelete={handleDelete} />
      <Section title="Tanpa kelompok" items={categories.filter(c => c.type === 'expense' && !categoryGroup(c))} onEdit={openEdit} onDelete={handleDelete} />

      {sheetOpen && (
        <CategoryFormSheet
          open
          onClose={() => setSheetOpen(false)}
          initial={editing ?? undefined}
          typeLocked={!!editing && transactions.some(t => t.categoryId === editing.id)}
          onSubmit={async (payload) => {
            if ((!editing || duplicateKey(editing) !== duplicateKey(payload)) &&
              categories.some(c => c.id !== editing?.id && duplicateKey(c) === duplicateKey(payload))) {
              throw new FinanceError('Nama kategori sudah ada untuk tipe ini.')
            }
            if (editing) await updateCategory(editing.id, payload)
            else await addCategory(payload)
          }}
        />
      )}
    </div>
  )
}
