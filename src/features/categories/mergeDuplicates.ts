import { collection, doc, getDocsFromServer, writeBatch, type WriteBatch } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import type { Budget, Category, Transaction } from '../../types'
import { planMerge } from './duplicates'

const BATCH_LIMIT = 400 // batas Firestore 500 operasi per batch

/**
 * Gabungkan kategori dobel: transaksi & anggaran dipindah ke kategori asli, baru duplikatnya dihapus.
 * Data diambil langsung dari server (gagal kalau offline) supaya tidak ada transaksi yang terlewat.
 */
export async function mergeDuplicateCategories(uid: string) {
  async function load<T>(name: string) {
    const snap = await getDocsFromServer(collection(db, 'users', uid, name))
    return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))
  }

  const [categories, transactions, budgets] = await Promise.all([
    load<Category>('categories'),
    load<Transaction>('transactions'),
    load<Budget>('budgets'),
  ])
  const plan = planMerge(categories, transactions, budgets)
  const ref = (name: string, id: string) => doc(db, 'users', uid, name, id)

  // Urutan penting: hapus kategori paling akhir, jadi kalau terputus di tengah aman diulang
  const ops: ((b: WriteBatch) => void)[] = [
    ...plan.transactionUpdates.map((t) => (b: WriteBatch) => b.update(ref('transactions', t.id), { categoryId: t.categoryId })),
    ...plan.budgetUpdates.map((u) => (b: WriteBatch) => b.update(ref('budgets', u.id), { categoryIds: u.categoryIds })),
    ...plan.categoryDeletes.map((id) => (b: WriteBatch) => b.delete(ref('categories', id))),
  ]

  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    ops.slice(i, i + BATCH_LIMIT).forEach((op) => op(batch))
    await batch.commit()
  }

  return { removed: plan.categoryDeletes.length, moved: plan.transactionUpdates.length }
}
