// Hanya emulator lokal. Tidak menggunakan kredensial, .env, atau proyek produksi.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  connectFirestoreEmulator,
} from 'firebase/firestore'
import { ledger } from '../src/lib/ledger.ts'
import { walletTotals, summarize } from '../src/lib/finance.ts'

const uid = 'test-' + crypto.randomUUID()
const app = initializeApp({ projectId: 'demo-duetku' })
const db = getFirestore(app)
connectFirestoreEmulator(db, '127.0.0.1', 8799, { mockUserToken: { sub: uid } })
after(() => deleteApp(app))
const store = ledger(db, uid)
const ref = (name, id) => doc(db, 'users', uid, name, id)
const read = async (name, id) => {
  const snap = await getDoc(ref(name, id))
  return snap.exists() ? { id, ...snap.data() } : null
}
const all = async (name) =>
  (await getDocs(collection(db, 'users', uid, name))).docs.map((d) => ({ id: d.id, ...d.data() }))
const debt = (id) => read('debts', id)
const entry = (id) => read('transactions', id)
const wallet = async (id) =>
  walletTotals(await read('wallets', id), await all('transactions'), await all('transfers'))
const input = {
  name: 'Contoh',
  kind: 'debt',
  totalAmount: 100,
  dueDate: Date.now(),
  notes: '',
  opening: { walletId: 'w', date: Date.now() },
}
const setup = async (id) =>
  setDoc(ref('wallets', id), { name: id, icon: '💵', initialBalance: 500, createdAt: Date.now() })

test('Pinjaman masuk, bayar, koreksi, lunas dan hapus dari Beranda', async () => {
  await setup('w')
  const id = await store.createDebt(input)
  const d = await debt(id)
  assert.equal((await wallet('w')).balance, 600)
  assert.equal((await entry(d.openingId)).type, 'income')
  assert.equal((await entry(d.openingId)).debtId, id)
  const payment = await store.payDebt(d, 'w', 45)
  assert.equal((await debt(id)).paidAmount, 45)
  assert.equal((await wallet('w')).balance, 555)
  const old = await entry(payment)
  await assert.rejects(store.changeEntry(old, { ...old, amount: 101 }))
  assert.equal((await entry(payment)).amount, 45)
  await store.changeEntry(old, { ...old, amount: 100 })
  assert.equal((await debt(id)).status, 'paid')
  await assert.rejects(store.changeEntry(old, null))
  await assert.rejects(store.changeDebt(await debt(id), null))
  await store.changeEntry(await entry(payment), null)
  assert.equal((await debt(id)).status, 'active')
  assert.equal((await debt(id)).paidAmount, 0)
  assert.equal((await wallet('w')).balance, 600)
  await store.changeDebt(await debt(id), { ...input, totalAmount: 130 })
  assert.equal((await entry(d.openingId)).amount, 130)
  await store.changeDebt(await debt(id), null)
  assert.equal(await entry(d.openingId), null)
  assert.equal((await wallet('w')).balance, 500)
})

test('Piutang keluar dan diterima kembali tidak termasuk pendapatan', async () => {
  const d = await debt(await store.createDebt({ ...input, kind: 'receivable' }))
  assert.equal((await wallet('w')).balance, 400)
  const pay = await store.payDebt(d, 'w', 85)
  const report = summarize([await entry(d.openingId), await entry(pay)], new Map())
  assert.equal(report.regular.length, 0)
  assert.equal(report.separate.lent, 100)
  assert.equal(report.separate.received, 85)
  assert.equal((await wallet('w')).balance, 485)
})

test('Cicilan tanpa uang masuk dihitung sebagai belanja, dua pembayaran serentak tidak melampaui pokok', async () => {
  const d = await debt(await store.createDebt({ ...input, opening: undefined }))
  assert.equal(d.openingId, undefined)
  const results = await Promise.allSettled([store.payDebt(d, 'w', 80), store.payDebt(d, 'w', 70)])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const payments = (await all('transactions')).filter((t) => t.debtId === d.id)
  assert.equal(payments.length, 1)
  const paid = (await debt(d.id)).paidAmount
  assert.equal(summarize(payments, new Map()).expense, paid)
  assert.equal((await wallet('w')).balance, 485 - paid)
  assert.equal((await all('categories')).filter((c) => c.name === 'Bayar Hutang').length, 1)
})

test('Dua pembayaran sah yang bersamaan dijumlahkan di server', async () => {
  const d = await debt(await store.createDebt({ ...input, opening: undefined, kind: 'receivable' }))
  await Promise.all([store.payDebt(d, 'w', 30), store.payDebt(d, 'w', 40)])
  assert.equal((await debt(d.id)).paidAmount, 70)
  assert.equal((await all('transactions')).filter((t) => t.debtId === d.id).length, 2)
})

test('Dompet hilang tidak menghasilkan pembayaran atau pinjaman setengah tersimpan', async () => {
  const d = await debt(await store.createDebt({ ...input, opening: undefined }))
  const count = (await all('debts')).length
  await assert.rejects(store.createDebt({ ...input, opening: { walletId: 'hilang', date: Date.now() } }))
  await assert.rejects(store.payDebt(d, 'hilang', 20))
  assert.equal((await all('debts')).length, count)
  assert.equal((await debt(d.id)).paidAmount, 0)
  assert.equal((await all('transactions')).filter((t) => t.debtId === d.id).length, 0)
})

test('Tautan transaksi lama mengoreksi selisih dan menjaga pembayaran baru', async () => {
  await setDoc(ref('debts', 'old'), {
    name: 'Lama',
    totalAmount: 100,
    paidAmount: 50,
    createdAt: Date.now(),
    status: 'active',
  })
  const old = {
    walletId: 'w',
    categoryId: 'sys-debt',
    type: 'expense',
    amount: 50,
    source: 'debt',
    date: Date.now(),
    createdAt: Date.now(),
    description: 'Bayar',
  }
  await setDoc(ref('transactions', 'old'), old)
  await store.payDebt(await debt('old'), 'w', 10)
  await store.changeEntry(await entry('old'), { ...old, amount: 40 }, 'old')
  assert.equal((await debt('old')).paidAmount, 50)
  assert.equal((await debt('old')).legacyRemaining, 0)
  await store.changeEntry(await entry('old'), null)
  assert.equal((await debt('old')).paidAmount, 10)
})

test('Penyesuaian saldo atomik, transfer, perubahan nama dan formulir kedaluwarsa', async () => {
  await setup('a')
  await setup('b')
  const before = await wallet('a')
  const transfer = await store.transfer(
    { fromWalletId: 'a', toWalletId: 'b', date: Date.now(), amount: 80, note: '' },
    before
  )
  assert.equal((await wallet('a')).balance, 420)
  assert.equal((await wallet('b')).balance, 580)
  const change = { name: 'A', icon: before.icon, initialBalance: 480 }
  await assert.rejects(store.editWallet(before, change))
  await store.editWallet(await wallet('a'), change)
  await store.editWallet(await wallet('a'), { ...change, name: 'Baru' })
  assert.equal((await wallet('a')).balance, 400)
  const hist = await all('balanceAdjustments')
  assert.equal(hist.length, 1)
  assert.deepEqual([hist[0].before, hist[0].after, hist[0].difference], [420, 400, -20])
  await store.cancelTransfer(transfer)
  assert.equal((await wallet('a')).balance, 480)
  assert.equal((await wallet('b')).balance, 500)
})

test('Transaksi manual mengubah saldo, menolak kategori keliru dan mencegah koreksi dari data usang', async () => {
  const w = await wallet('a')
  await setDoc(ref('categories', 'save'), {
    name: 'Emas',
    type: 'expense',
    group: 'savings',
    createdAt: Date.now(),
  })
  const input = {
    walletId: 'a',
    categoryId: 'save',
    amount: 50,
    date: Date.now(),
    source: 'manual',
    description: 'Emas',
    type: 'expense',
  }
  await assert.rejects(store.addEntry({ ...input, type: 'income' }))
  const id = await store.addEntry(input)
  assert.equal((await wallet('a')).balance, w.balance - 50)
  assert.equal((await entry(id)).groupAtEntry, 'savings')
  await assert.rejects(store.editWallet(w, { name: 'A', icon: '💵', initialBalance: 100 }))
  await store.changeEntry(await entry(id), { ...input, walletId: 'b' })
  assert.equal((await wallet('a')).balance, w.balance)
  await store.changeEntry(await entry(id), null)
  assert.equal((await wallet('b')).balance, 500)
})
