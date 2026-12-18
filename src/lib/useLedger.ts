import { useAuth } from '../features/auth/useAuth'
import { db } from './firebase'
import { ledger } from './ledger'

export function useLedger() {
  const { user } = useAuth()
  return ledger(db, user?.uid ?? '')
}
