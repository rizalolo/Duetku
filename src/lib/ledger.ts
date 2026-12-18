import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  runTransaction,
  type Firestore,
  type Transaction as Write,
  type DocumentSnapshot,
} from 'firebase/firestore'
import type { Category, Debt, DebtKind, Transaction, Transfer, Wallet, WalletWithBalance } from '../types'
import { categoryGroup, FinanceError, installment, progress, systemCategories } from './finance.ts'

export type DebtInput = Pick<Debt, 'name' | 'kind' | 'totalAmount' | 'dueDate' | 'notes' | 'legacyAsExpense'> & {
  opening?: { walletId: string; date: number }
}
type Entry = Omit<Transaction, 'id' | 'createdAt'>
type TransferInput = Omit<Transfer, 'id' | 'createdAt'>
const changed = 'Data sudah berubah. Tutup formulir lalu periksa data terbaru.'

function read<T>(snap: DocumentSnapshot): T {
  if (!snap.exists()) throw new FinanceError(changed)
  return { ...snap.data(), id: snap.id } as T
}

function validate(amount: number, date: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new FinanceError('Jumlah rupiah tidak valid.')
  if (!Number.isFinite(new Date(date).getTime())) throw new FinanceError('Tanggal tidak valid.')
}

function sameWallet(now: Wallet, before: WalletWithBalance) {
  if (
    now.initialBalance !== before.initialBalance ||
    now.revision !== before.revision ||
    now.name !== before.name ||
    now.icon !== before.icon
  )
    throw new FinanceError(changed)
}

export function ledger(db: Firestore, uid: string) {
  if (!uid) throw new FinanceError('Belum login')
  const col = (name: string) => collection(db, 'users', uid, name)
  const wallet = (id: string) => doc(col('wallets'), id)
  const entry = (id: string) => doc(col('transactions'), id)
  const debt = (id: string) => doc(col('debts'), id)
  const touch = (tx: Write, id: string) => tx.update(wallet(id), { revision: increment(1) })

  // Ambil calon kategori lama dari server. ID tetap untuk dua perangkat yang membuatnya bersamaan.
  async function categoryFor(kind: DebtKind, opening: boolean) {
    const id = opening ? (`sys-open-${kind}` as const) : (`sys-${kind}` as const)
    const spec = systemCategories[id]
    const snap = await getDocsFromServer(col('categories'))
    const old =
      snap.docs.find((c) => c.id === id) ??
      snap.docs.find((c) => {
        const cat = { ...c.data(), id: c.id } as Category
        return cat.type === spec.type && cat.name.trim().toLowerCase() === spec.name.toLowerCase()
      })
    return { spec, ref: doc(col('categories'), old?.id ?? id) }
  }

  // Dipanggil setelah pembacaan terakhir. Kategori dan uang disimpan dalam commit yang sama.
  async function postDebt(
    tx: Write,
    category: Awaited<ReturnType<typeof categoryFor>>,
    id: string,
    data: Pick<Entry, 'walletId' | 'amount' | 'description' | 'date' | 'debtId' | 'debtEvent' | 'asExpense'>
  ) {
    const { spec, ref } = category
    validate(data.amount, data.date)
    const [categoryDoc, walletDoc] = await Promise.all([tx.get(ref), tx.get(wallet(data.walletId))])
    read<Wallet>(walletDoc)
    if (!categoryDoc.exists()) tx.set(ref, { ...spec, createdAt: Date.now() })
    else if (categoryDoc.data().type !== spec.type) throw new FinanceError('Tipe kategori otomatis tidak sesuai.')
    touch(tx, data.walletId)
    tx.set(entry(id), {
      ...data,
      categoryId: ref.id,
      type: spec.type,
      debtKind: spec.group,
      source: 'debt',
      createdAt: Date.now(),
    })
  }

  async function createDebt(input: DebtInput) {
    const { opening, name, kind, totalAmount, dueDate, notes } = input
    validate(totalAmount, dueDate)
    const ref = doc(col('debts'))
    const category = opening && (await categoryFor(kind, true))
    const openingId = doc(col('transactions')).id
    await runTransaction(db, async (tx) => {
      if (opening && category) {
        await postDebt(tx, category, openingId, {
          ...opening,
          debtId: ref.id,
          debtEvent: 'opening',
          amount: totalAmount,
          description: name,
        })
      }
      tx.set(ref, {
        name,
        kind,
        totalAmount,
        dueDate,
        notes,
        cashMoved: !!opening,
        ...(opening && { openingId }),
        ...progress(totalAmount, 0),
        legacyRemaining: 0,
        createdAt: Date.now(),
      })
    })
    return ref.id
  }

  async function payDebt(before: Debt, walletId: string, amount: number) {
    const kind = before.kind ?? 'debt'
    const category = await categoryFor(kind, false)
    const ref = doc(col('transactions'))
    const date = Date.now()
    await runTransaction(db, async (tx) => {
      const current = read<Debt>(await tx.get(debt(before.id)))
      if ((current.kind ?? 'debt') !== kind || installment(current) !== installment(before))
        throw new FinanceError(changed)
      const next = progress(current.totalAmount, current.paidAmount + amount)
      await postDebt(tx, category, ref.id, {
        walletId,
        amount,
        date,
        description: current.name,
        debtId: current.id,
        debtEvent: 'payment',
        asExpense: installment(current),
      })
      tx.update(debt(current.id), { ...next, legacyRemaining: current.legacyRemaining ?? current.paidAmount })
    })
    return ref.id
  }

  async function changeDebt(before: Debt, input: DebtInput | null) {
    await runTransaction(db, async (tx) => {
      const ref = debt(before.id)
      const d = read<Debt>(await tx.get(ref))
      if (
        d.totalAmount !== before.totalAmount ||
        d.paidAmount !== before.paidAmount ||
        d.name !== before.name ||
        d.notes !== before.notes ||
        d.dueDate !== before.dueDate ||
        d.legacyAsExpense !== before.legacyAsExpense
      )
        throw new FinanceError(changed)
      if (!input && d.paidAmount > (d.legacyRemaining ?? d.paidAmount)) {
        throw new FinanceError(
          'Masih ada pembayaran terhubung. Hapus pembayaran di Beranda dulu jika ingin membatalkannya.'
        )
      }
      if (input) {
        validate(input.totalAmount, input.dueDate)
        if (input.kind !== (d.kind ?? 'debt')) throw new FinanceError('Jenis pinjaman tidak bisa diubah.')
      }
      if (d.openingId) {
        const start = read<Transaction>(await tx.get(entry(d.openingId)))
        if (start.debtId !== d.id || start.debtEvent !== 'opening') throw new FinanceError(changed)
        const walletDoc = await tx.get(wallet(start.walletId))
        if ((!input || input.totalAmount !== d.totalAmount) && walletDoc.exists()) touch(tx, start.walletId)
        if (!input) tx.delete(entry(start.id))
        else if (input.totalAmount !== d.totalAmount || input.name !== d.name) {
          tx.update(entry(start.id), {
            amount: input.totalAmount,
            ...(start.description === d.name && { description: input.name }),
          })
        }
      }
      if (!input) tx.delete(ref)
      else {
        const { name, totalAmount, dueDate, notes, kind } = input
        tx.update(ref, {
          name,
          totalAmount,
          dueDate,
          notes,
          kind,
          ...progress(totalAmount, d.paidAmount),
          ...(d.cashMoved == null && { legacyAsExpense: !!input.legacyAsExpense }),
        })
      }
    })
  }

  // Validasi ulang kategori saat menyimpan, termasuk ketika daftar berubah di perangkat lain.
  async function manual(tx: Write, data: Entry) {
    validate(data.amount, data.date)
    const category = read<Category>(await tx.get(doc(col('categories'), data.categoryId)))
    if (category.type !== data.type || data.source === 'debt' || data.debtId) throw new FinanceError(changed)
    const { walletId, categoryId, type, amount, date, description, source } = data
    return { walletId, categoryId, type, amount, date, description, source, groupAtEntry: categoryGroup(category) }
  }

  async function addEntry(data: Entry) {
    const ref = doc(col('transactions'))
    await runTransaction(db, async (tx) => {
      const payload = await manual(tx, data)
      touch(tx, data.walletId)
      tx.set(ref, { ...payload, createdAt: Date.now() })
    })
    return ref.id
  }

  // null = hapus. Pembayaran lama boleh dipasangkan secara eksplisit tanpa menambah progres dua kali.
  async function changeEntry(before: Transaction, input: Entry | null, linkId?: string) {
    await runTransaction(db, async (tx) => {
      const ref = entry(before.id)
      const old = read<Transaction>(await tx.get(ref))
      if (
        old.amount !== before.amount ||
        old.debtId !== before.debtId ||
        old.categoryId !== before.categoryId ||
        old.walletId !== before.walletId ||
        old.date !== before.date ||
        old.description !== before.description ||
        old.type !== before.type ||
        old.source !== before.source
      )
        throw new FinanceError(changed)
      if (input) validate(input.amount, input.date)
      const oldWallet = await tx.get(wallet(old.walletId))
      if (input) read<Wallet>(await tx.get(wallet(input.walletId)))
      let payload: Partial<Entry> = {}
      if (old.source === 'debt') {
        if (input && (input.type !== old.type || input.categoryId !== old.categoryId))
          throw new FinanceError(changed)
        if (input) {
          const { amount, walletId, date, description } = input
          payload = { amount, walletId, date, description }
        }
        if (old.debtEvent === 'opening') {
          if (!input || input.amount !== old.amount)
            throw new FinanceError('Ubah pokok pinjaman di menu Anggaran → Utang.')
        } else if (old.debtId || linkId) {
          const parent = debt(old.debtId || linkId!)
          const d = read<Debt>(await tx.get(parent))
          const kind = d.kind ?? 'debt'
          if (old.type !== (kind === 'debt' ? 'expense' : 'income')) throw new FinanceError(changed)
          let legacyRemaining = d.legacyRemaining ?? d.paidAmount
          if (!old.debtId) {
            if (old.amount > legacyRemaining)
              throw new FinanceError('Jumlah melebihi progres lama yang belum dihubungkan.')
            legacyRemaining -= old.amount
            Object.assign(payload, {
              debtId: d.id,
              debtKind: kind,
              debtEvent: 'payment',
              asExpense: installment(d),
            })
          }
          const next = progress(d.totalAmount, d.paidAmount - old.amount + (input?.amount ?? 0))
          if (next.paidAmount < legacyRemaining) throw new FinanceError(changed)
          tx.update(parent, { ...next, legacyRemaining })
        }
      } else if (input) payload = await manual(tx, input)
      if (oldWallet.exists()) touch(tx, old.walletId)
      if (input && input.walletId !== old.walletId) touch(tx, input.walletId)
      if (input) tx.update(ref, payload)
      else tx.delete(ref)
    })
  }

  async function editWallet(before: WalletWithBalance, input: Pick<Wallet, 'initialBalance' | 'name' | 'icon'>) {
    const ref = wallet(before.id)
    const difference = input.initialBalance - before.initialBalance
    const after = before.balance + difference
    if (![difference, after, input.initialBalance].every(Number.isSafeInteger))
      throw new FinanceError('Saldo tidak valid.')
    await runTransaction(db, async (tx) => {
      sameWallet(read<Wallet>(await tx.get(ref)), before)
      tx.update(ref, { ...input, revision: increment(1) })
      if (difference !== 0)
        tx.set(doc(col('balanceAdjustments')), {
          walletId: ref.id,
          walletName: input.name,
          before: before.balance,
          after,
          difference,
          createdAt: Date.now(),
        })
    })
  }

  async function transfer(data: TransferInput, before: WalletWithBalance) {
    validate(data.amount, data.date)
    if (data.fromWalletId === data.toWalletId || data.fromWalletId !== before.id || data.amount > before.balance)
      throw new FinanceError('Periksa tujuan transfer dan saldo yang tersedia.')
    const ref = doc(col('transfers'))
    await runTransaction(db, async (tx) => {
      sameWallet(read<Wallet>(await tx.get(wallet(before.id))), before)
      read<Wallet>(await tx.get(wallet(data.toWalletId)))
      touch(tx, before.id)
      touch(tx, data.toWalletId)
      tx.set(ref, { ...data, createdAt: Date.now() })
    })
    return ref.id
  }

  async function cancelTransfer(id: string) {
    await runTransaction(db, async (tx) => {
      const ref = doc(col('transfers'), id)
      const t = read<Transfer>(await tx.get(ref))
      const wallets = await Promise.all([tx.get(wallet(t.fromWalletId)), tx.get(wallet(t.toWalletId))])
      for (const w of wallets) if (w.exists()) touch(tx, w.id)
      tx.delete(ref)
    })
  }

  return { createDebt, payDebt, changeDebt, addEntry, changeEntry, editWallet, transfer, cancelTransfer }
}
