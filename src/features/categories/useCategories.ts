import { useUserCollection, useFirestoreActions } from '../../lib/firestore'
import type { Category } from '../../types'

export function useCategories() {
  const { data, loading, error } = useUserCollection<Category>('categories')
  const { add, update, remove } = useFirestoreActions('categories')

  function addCategory(payload: Omit<Category, 'id' | 'createdAt'>) {
    return add({ ...payload, createdAt: Date.now() })
  }

  function updateCategory(id: string, payload: Partial<Omit<Category, 'id'>>) {
    return update(id, payload)
  }

  function deleteCategory(id: string) {
    return remove(id)
  }

  return { categories: data, loading, error, addCategory, updateCategory, deleteCategory }
}
