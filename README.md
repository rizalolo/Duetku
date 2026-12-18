# Keuangan — Aplikasi Keuangan Pribadi

PWA (bisa diinstall di Android & diakses di browser desktop) untuk mencatat
transaksi, budgeting, dan analisis keuangan pribadi. Backend: Firebase
(Auth Google + Firestore).

## Pembaruan utang, piutang dan Excel

Baca [panduan pembaruan](PANDUAN-UPDATE.md) untuk memasang versi ini di repo yang sudah terhubung ke Vercel, melihat aturan perhitungan dan menghubungkan pembayaran lama. Pengguna baru bisa mengikuti langkah di bawah.

## Cara menjalankan

1. Pasang dependensi dengan Node.js 24 LTS dan npm.
   ```
   npm ci
   ```

2. Salin `.env.example` menjadi `.env.local` jika belum ada. Isi nilainya dari Firebase Console -> Project Settings -> General ->
   Your apps -> SDK setup and configuration:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

3. Di Firebase Console, pastikan:
   - Authentication -> Sign-in method -> Google sudah diaktifkan
   - Firestore Database sudah dibuat (gunakan mode production dan aturan akses per pengguna)
   - Domain tempat kamu run app (misal localhost) ada di Authentication -> Settings -> Authorized domains (localhost biasanya sudah otomatis ada)

4. Terapkan Firestore security rules (isinya sudah ada di file `firestore.rules`
   di root project ini). Cara paling gampang: buka Firebase Console ->
   Firestore Database -> Rules, lalu copy-paste isi file itu, klik Publish.

5. Jalankan dev server:
   ```
   npm run dev
   ```
   Buka URL yang muncul (biasanya http://localhost:5173), login dengan
   akun Google kamu.

## Kalau ada error

Kalau muncul error pas login atau nyimpan data (misal auth/unauthorized-domain
atau permission-denied), itu biasanya karena langkah 3 atau 4 di atas belum
selesai. Kirim pesan error persisnya untuk dibantu diperbaiki.

## Struktur data Firestore

Semua data disimpan di bawah users/{uid}/... - lihat src/types/index.ts
untuk skema lengkap tiap koleksi (wallets, categories, transactions, transfers, balanceAdjustments, budgets, debts).
