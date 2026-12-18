import { formatRupiah } from '../../lib/format'

interface MoneyProps {
  value: number
  /** Ukuran font digit dalam px (otomatis mengecil untuk angka sangat panjang) */
  size?: number
  showPlus?: boolean
  className?: string
}

/** Rupiah dengan "Rp" kecil dan digit besar (font display, tabular). Selalu satu baris. */
export function Money({ value, size = 36, showPlus = false, className = '' }: MoneyProps) {
  const abs = Math.abs(Math.round(value))
  const digits = abs.toLocaleString('id-ID')
  const sign = value < 0 ? '-' : showPlus && value > 0 ? '+' : ''
  const len = digits.length
  const scale = len <= 9 ? 1 : len <= 11 ? 0.86 : len <= 13 ? 0.72 : 0.6
  return (
    <span className={`font-num font-bold inline-flex items-baseline max-w-full ${className}`} style={{ fontSize: size * scale }}>
      {sign && <span className="mr-1">{sign}</span>}
      <span className="font-semibold mr-1.5 opacity-75" style={{ fontSize: '0.5em' }}>Rp</span>
      <span>{digits}</span>
    </span>
  )
}

// Ukuran mengikuti lebar induk dengan kelas @container.
export function FitRupiah({ value, max = 18 }: { value: number; max?: number }) {
  const text = formatRupiah(value)
  return (
    <p
      className="font-num font-bold leading-tight whitespace-nowrap"
      style={{ fontSize: `clamp(10px, ${(100 / (text.length * 0.62)).toFixed(2)}cqw, ${max}px)` }}
    >
      {text}
    </p>
  )
}
