import { useId, useRef } from 'react'
import { formatRupiahCompact } from '../../lib/format'
import type { DailyFlow } from '../../lib/stats'

interface DailyLineChartProps {
  data: DailyFlow[] // satu entri per hari dalam bulan
  lastDay: number // hari terakhir yang digambar (hari ini untuk bulan berjalan)
  selectedDay: number | null
  onSelect: (day: number) => void
}

const W = 340
const H = 160
const PL = 12
const PR = 12
const PT = 18
const PB = 22

const signed = (v: number) => `${v > 0 ? '+' : ''}${formatRupiahCompact(v)}`

/**
 * Line chart arus kas bersih per hari (pemasukan − pengeluaran).
 * Di atas garis nol = surplus (hijau), di bawah = defisit (oranye/merah).
 * Ketuk atau geser untuk memilih hari.
 */
export function DailyLineChart({ data, lastDay, selectedDay, onSelect }: DailyLineChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const uid = useId().replace(/:/g, '')
  const n = data.length
  const step = (W - PL - PR) / Math.max(1, n - 1)
  const visible = data.filter((d) => d.day <= lastDay)

  const hi = Math.max(0, ...visible.map((d) => d.net))
  const lo = Math.min(0, ...visible.map((d) => d.net))
  const range = hi - lo || 1
  const x = (day: number) => PL + (day - 1) * step
  const y = (v: number) => PT + (H - PT - PB) * (1 - (v - lo) / range)
  const zeroY = y(0)

  const line = visible.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(d.day).toFixed(1)},${y(d.net).toFixed(1)}`).join(' ')
  const area =
    visible.length > 0
      ? `${line} L${x(visible[visible.length - 1].day).toFixed(1)},${zeroY.toFixed(1)} L${x(visible[0].day).toFixed(1)},${zeroY.toFixed(1)} Z`
      : ''

  const ticks = [1, 5, 10, 15, 20, 25].filter((d) => d < n - 1)
  ticks.push(n)

  function pick(clientX: number) {
    const el = svgRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0) return
    const px = ((clientX - rect.left) / rect.width) * W
    const day = Math.round((px - PL) / step) + 1
    onSelect(Math.min(Math.max(1, day), Math.max(1, lastDay)))
  }

  const sel = selectedDay !== null ? data[selectedDay - 1] : undefined
  const muted = { fill: 'var(--color-text-muted)' }
  const colorOf = (v: number) => (v > 0 ? 'var(--color-income)' : v < 0 ? 'var(--color-expense)' : 'var(--color-text-muted)')

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto select-none"
      style={{ touchAction: 'pan-y' }}
      role="img"
      aria-label="Grafik arus kas harian"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        pick(e.clientX)
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) pick(e.clientX)
      }}
    >
      <defs>
        <clipPath id={`${uid}-up`}>
          <rect x={0} y={0} width={W} height={Math.max(0, zeroY)} />
        </clipPath>
        <clipPath id={`${uid}-down`}>
          <rect x={0} y={zeroY} width={W} height={Math.max(0, H - zeroY)} />
        </clipPath>
      </defs>

      {/* garis bantu: puncak, nol (garis tegas), dasar */}
      {hi > 0 && <line x1={PL} x2={W - PR} y1={y(hi)} y2={y(hi)} stroke="var(--color-line)" strokeWidth={1} strokeDasharray="3 3" />}
      {lo < 0 && <line x1={PL} x2={W - PR} y1={y(lo)} y2={y(lo)} stroke="var(--color-line)" strokeWidth={1} strokeDasharray="3 3" />}
      <line x1={PL} x2={W - PR} y1={zeroY} y2={zeroY} strokeWidth={1.5} style={{ stroke: 'var(--color-text-faint)' }} />
      {hi > 0 && (
        <text x={PL} y={y(hi) - 5} fontSize={10} style={muted}>
          {signed(hi)}
        </text>
      )}
      {lo < 0 && (
        <text x={PL} y={y(lo) - 4} fontSize={10} style={muted}>
          {signed(lo)}
        </text>
      )}
      <text x={W - PR} y={zeroY - 4} fontSize={10} textAnchor="end" style={muted}>
        0
      </text>

      {/* area + garis: hijau di atas nol, oranye di bawah nol */}
      {area && (
        <>
          <path d={area} clipPath={`url(#${uid}-up)`} style={{ fill: 'var(--color-income)', opacity: 0.16 }} />
          <path d={area} clipPath={`url(#${uid}-down)`} style={{ fill: 'var(--color-expense)', opacity: 0.16 }} />
        </>
      )}
      {line && (
        <>
          <path d={line} clipPath={`url(#${uid}-up)`} fill="none" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: 'var(--color-income)' }} />
          <path d={line} clipPath={`url(#${uid}-down)`} fill="none" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: 'var(--color-expense)' }} />
        </>
      )}

      {visible.map((d) =>
        d.items.length > 0 ? <circle key={d.day} cx={x(d.day)} cy={y(d.net)} r={2.6} style={{ fill: colorOf(d.net) }} /> : null
      )}

      {sel && sel.day <= lastDay && (
        <>
          <line x1={x(sel.day)} x2={x(sel.day)} y1={PT} y2={H - PB} strokeWidth={1.5} strokeDasharray="3 3" style={{ stroke: 'var(--color-text-muted)' }} />
          <circle cx={x(sel.day)} cy={y(sel.net)} r={5.5} strokeWidth={2.5} style={{ fill: colorOf(sel.net), stroke: 'var(--color-surface)' }} />
        </>
      )}

      {ticks.map((d) => (
        <text key={d} x={x(d)} y={H - 6} fontSize={10} textAnchor="middle" style={d === selectedDay ? { fill: 'var(--color-text)', fontWeight: 700 } : muted}>
          {d}
        </text>
      ))}
    </svg>
  )
}
