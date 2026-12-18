import { useEffect } from 'react'
import { collection, doc, getDocsFromServer, limit, query, writeBatch } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../auth/AuthContext'
import { DEFAULT_CATEGORIES } from './defaultCategories'

/**
 * Isi kategori default untuk user baru. Dipasang SEKALI saja (di AppShell).
 * - Hanya jalan kalau SERVER memastikan koleksinya kosong (bukan cache kosong saat offline).
 * - ID dokumen tetap, jadi kalaupun jalan dua kali (2 tab / 2 HP) hasilnya tidak dobel.
 */
export function useSeedCategories() {
  const { user } = useAuth()
  const uid = user?.uid

  useEffect(() => {
    if (!uid) return
    let busy = false
    let done = false

    async function seed() {
      if (busy || done || !uid) return
      busy = true
      try {
        const col = collection(db, 'users', uid, 'categories')
        const snap = await getDocsFromServer(query(col, limit(1)))
        if (snap.empty) {
          const batch = writeBatch(db)
          const createdAt = Date.now()
          DEFAULT_CATEGORIES.forEach((cat) => {
            const slug = cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
            batch.set(doc(col, `default-${cat.type}-${slug}`), { ...cat, createdAt })
          })
          await batch.commit()
        }
        done = true
      } catch (err) {
        console.warn('Cek kategori default ditunda (offline?):', err)
      } finally {
        busy = false
      }
    }

    seed()
    window.addEventListener('online', seed)
    return () => window.removeEventListener('online', seed)
  }, [uid])
}
