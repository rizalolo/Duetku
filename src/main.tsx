import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const root = createRoot(document.getElementById('root')!)

async function start() {
  // Firebase Auth dapat gagal saat modul diimpor jika konfigurasi lokal belum disalin.
  const configured = import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID
  if (!configured) {
    root.render(
      <main className="max-w-md mx-auto px-6 py-16">
        <h1 className="text-2xl font-bold">Konfigurasi Firebase belum lengkap</h1>
        <p className="mt-3 text-text-muted">
          Periksa variabel VITE_FIREBASE di .env.local atau pengaturan proyek Vercel.
          Jalankan ulang server lokal atau deploy ulang setelah memperbarui konfigurasi.
        </p>
      </main>,
    )
    return
  }
  try {
    const { default: App } = await import('./App.tsx')
    root.render(<StrictMode><App /></StrictMode>)
  } catch {
    root.render(
      <main className="max-w-md mx-auto px-6 py-16">
        <h1 className="text-2xl font-bold">Aplikasi belum berhasil dimuat</h1>
        <button className="mt-4 text-brand-ink" onClick={() => location.reload()}>Muat ulang</button>
      </main>,
    )
  }
}

void start()
