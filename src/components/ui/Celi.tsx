import mascotFull from '../../assets/mascot.webp'
import mascotHead from '../../assets/mascot-head.webp'

export type CeliMood = 'smile' | 'proud' | 'worried'

interface CeliProps {
  mood?: CeliMood
  /** Tinggi maskot dalam px (lebar mengikuti rasio gambar) */
  size?: number
  className?: string
}

/** Rasio lebar/tinggi gambar maskot (435 x 520) */
const RATIO = 435 / 520

/**
 * Maskot app: burung teal bertopi baret, membawa koin Rp.
 * Nama komponen (Celi, CeliAvatar, CeliMood) dipertahankan agar semua pemanggil lama tidak berubah.
 *
 * Gambarnya hanya satu pose. Prop `mood` tetap diterima: 'worried' menampilkan lencana "!" oranye
 * di pojok kanan atas; 'smile' dan 'proud' tampil sama.
 */
export function Celi({ mood = 'smile', size = 96, className = '' }: CeliProps) {
  return (
    <span
      role="img"
      aria-label={mood === 'worried' ? 'Maskot, ada peringatan' : 'Maskot'}
      className={`inline-block shrink-0 ${className}`}
      style={{ width: size * RATIO, height: size }}
    >
      <span className="relative block w-full h-full">
        <img
          src={mascotFull}
          alt=""
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />
        {mood === 'worried' && (
          <span
            aria-hidden
            className="absolute right-0 top-0 flex items-center justify-center rounded-full bg-warn text-white border-2 border-border font-extrabold leading-none"
            style={{ width: size * 0.26, height: size * 0.26, fontSize: size * 0.17 }}
          >
            !
          </span>
        )}
      </span>
    </span>
  )
}

/** Avatar bulat kecil (header Beranda): hanya kepala maskot */
export function CeliAvatar({ size = 44, mood = 'smile' }: { size?: number; mood?: CeliMood }) {
  return (
    <span
      role="img"
      aria-label="Maskot"
      className="relative inline-flex rounded-full bg-accent border-2 border-border shrink-0 overflow-hidden card-shadow"
      style={{ width: size, height: size }}
    >
      <img src={mascotHead} alt="" draggable={false} className="w-full h-full object-cover select-none pointer-events-none" />
      {mood === 'worried' && <span aria-hidden className="absolute right-0 top-0 w-2.5 h-2.5 rounded-full bg-warn border-2 border-border" />}
    </span>
  )
}
