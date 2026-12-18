import type { summarize } from './finance.ts'
import type { expenseSplit } from './stats.ts'
import { formatRupiah } from './format.ts'
import type { CategoryTotal } from './stats'

export interface MonthlyInsightInput {
  income: number
  expense: number
  split: ReturnType<typeof expenseSplit>
  separate: ReturnType<typeof summarize>['separate']
  topExpense: CategoryTotal[]
  expenseChangePct: number | null // vs bulan lalu, null kalau tidak ada data pembanding
}

export interface MonthlyInsight {
  headline: string
  paragraph: string
  bullets: string[]
}

const WANTS_IDEAL_MAX = 30 // % dari total pengeluaran — aturan umum needs/wants

export function generateMonthlyInsight(input: MonthlyInsightInput): MonthlyInsight | null {
  const { income, expense, split, topExpense, expenseChangePct } = input
  const { savings, borrowed, repaid, lent, received } = input.separate
  if (!income && !expense && !savings && !borrowed && !repaid && !lent && !received) return null

  const net = income - expense
  const savingsRate = income > 0 ? (net / income) * 100 : null
  const wantsPct = split.total > 0 ? (split.wants / split.total) * 100 : 0

  let headline: string
  if (income === 0) {
    headline = expense ? 'Belum ada pemasukan bulan ini' : 'Pergerakan saldo bulan ini'
  } else if (net < 0) {
    headline = 'Waspada, Pengeluaran Melebihi Pemasukan ⚠️'
  } else if (savingsRate !== null && savingsRate >= 20) {
    headline = 'Ada selisih positif bulan ini'
  } else {
    headline = net === 0 ? 'Pemasukan dan pengeluaran seimbang' : 'Pengeluaran di bawah pemasukan'
  }

  const paragraphParts: string[] = []
  if (income > 0) {
    paragraphParts.push(
      `Pendapatan kamu ${formatRupiah(income)} ${
        net >= 0 ? `cukup untuk menutup pengeluaran ${formatRupiah(expense)}` : `tidak cukup menutup pengeluaran ${formatRupiah(expense)}`
      }, ${net >= 0 ? 'menyisakan' : 'kurang'} ${formatRupiah(Math.abs(net))}${
        savingsRate !== null ? ` (${Math.abs(savingsRate).toFixed(0)}% dari pendapatan)` : ''
      }.`
    )
  } else if (expense > 0) {
    paragraphParts.push(`Belum ada pemasukan tercatat, sementara pengeluaran sudah ${formatRupiah(expense)}.`)
  }
  const paragraph = paragraphParts.join(' ')

  const bullets: string[] = []

  if (savings) bullets.push(`💡 Kamu menyisihkan ${formatRupiah(savings)} untuk tabungan dan investasi.`)
  if (borrowed || repaid) bullets.push(`💡 Utang yang diterima ${formatRupiah(borrowed)} dan dibayar ${formatRupiah(repaid)}.`)
  if (lent || received) bullets.push(`💡 Kamu meminjamkan ${formatRupiah(lent)} dan menerima kembali ${formatRupiah(received)}.`)
  if (split.social) bullets.push(`💡 Pengeluaran sosial dan keluarga mencapai ${formatRupiah(split.social)}.`)
  if (split.installments) bullets.push(`💡 Pengeluaran sudah mencakup cicilan belanja ${formatRupiah(split.installments)}.`)

  if (split.wants > 0) {
    if (wantsPct > WANTS_IDEAL_MAX) {
      bullets.push(
        `⚠️ Porsi "Keinginan" mencapai ${wantsPct.toFixed(0)}% dari pengeluaran, melebihi idealnya sekitar ${WANTS_IDEAL_MAX}%. Coba evaluasi lagi pengeluaran non-esensial.`
      )
    } else {
      bullets.push(`✅ Porsi "Keinginan" ${wantsPct.toFixed(0)}% dari pengeluaran — masih di batas wajar (idealnya ≤${WANTS_IDEAL_MAX}%).`)
    }
  }

  if (topExpense.length > 0) {
    const top = topExpense[0]
    bullets.push(`💡 Kategori pengeluaran terbesar: ${top.name} (${formatRupiah(top.total)}, ${top.percentage.toFixed(0)}% dari total).`)
  }

  if (expenseChangePct !== null) {
    if (expenseChangePct > 10) {
      bullets.push(`📈 Pengeluaran naik ${expenseChangePct.toFixed(0)}% dibanding bulan lalu.`)
    } else if (expenseChangePct < -10) {
      bullets.push(`📉 Pengeluaran turun ${Math.abs(expenseChangePct).toFixed(0)}% dibanding bulan lalu — bagus, ada penghematan.`)
    }
  }

  return { headline, paragraph, bullets }
}
