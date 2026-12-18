# Duetku · Panduan pembaruan

Paket ini memakai kode `rizalolo/Duetku` dari cabang `main` pada commit `43fc6cddba5ec9348f0bcab4b528c30eed25a33a` (duplikat done). Nama paket, berkas penanganan duplikat, dan struktur proyek cocok dengan catatan 13 Desember. ZIP unggahan melebihi batas baca 32 MiB sehingga perubahan yang hanya tersimpan di komputer kamu belum bisa dibandingkan.

## Memasang lewat VS Code

1. Buka folder repo lama di VS Code. Cek `git status --short` dan `git rev-parse --short HEAD`. Simpan salinan perubahan lokal sebelum menimpa file. Jika ada perubahan lokal atau commit lebih baru dari `43fc6cd`, bandingkan dulu dengan fitur **Select for Compare** dan **Compare with Selected** di VS Code.
2. Ekstrak ZIP ke lokasi terpisah. Buka folder `apps-keuangan` di hasil ekstraksi. Salin **isi** folder itu ke root repo lama, sejajar dengan `package.json`. Gabungkan folder yang ada. Pertahankan `.git` dan `.env.local` lama. Paket ini memperbarui dependensi dan konfigurasi Vite, jadi menyalin `src` saja belum cukup.
3. Gunakan Node.js 24 LTS dan npm. Di terminal folder repo, jalankan perintah berikut.

```sh
npm ci
npm run lint
npm test
npm run build
npm run dev
```

4. Periksa tampilan. Server lokal tetap memakai tujuan Firebase yang ada di `.env.local`. Pencatatan di lokal dapat mengubah data asli jika memakai proyek dan akun yang sama. Gunakan akun uji untuk percobaan. Tekan Ctrl+C untuk menghentikan server.
5. Setelah memeriksa perubahan dengan `git status` dan `git diff`, jalankan perintah di bawah jika cabang produksi kamu masih `main`. Tinjau daftar file sebelum commit. Pastikan file rahasia tidak ikut.

```sh
git add src tests package.json package-lock.json vite.config.ts .gitignore README.md PANDUAN-UPDATE.md
git diff --cached --stat
git commit -m "Perbarui utang, piutang, ikhtisar dan ekspor Excel"
git push origin main
```

Vercel menggunakan koneksi GitHub yang sudah ada. Pastikan variabel `VITE_FIREBASE_*` di Vercel tetap sama. Paket ini tidak membawa kredensial, data pribadi, folder `.git`, `node_modules`, atau hasil build. Tidak ada perubahan pada `firestore.rules`. Aturan yang disertakan sudah mencakup subkoleksi pengguna, termasuk `balanceAdjustments`. Tidak perlu mengimpor ulang transaksi atau menjalankan migrasi massal.

Sesudah deployment berhasil, muat ulang aplikasi di setiap perangkat sebelum menulis data. Jika menggunakan PWA, tutup semua jendela aplikasi lalu buka kembali. Versi lama belum mengenal tautan pembayaran baru.

## Cara mencatat

Masuk ke **Anggaran → Utang & Piutang**. Kotak perpindahan uang awalnya kosong. Centang bila saldo memang perlu berubah saat pinjaman dibuat. Pilih dompet, tanggal dan jam. Gunakan **Bayar** atau **Terima** di kartu pinjaman agar progres ikut berubah.

| Kejadian | Dampak di dompet | Dampak di Ikhtisar |
| --- | --- | --- |
| Terima pinjaman dengan kotak dicentang | Bertambah | Utang diterima |
| Bayar pinjaman tersebut | Berkurang | Utang dibayar |
| Pinjamkan uang dengan kotak dicentang | Berkurang | Piutang diberikan |
| Terima pengembalian | Bertambah | Piutang kembali |
| Buat utang tanpa mencentang kotak | Tetap | Belum ada pengeluaran |
| Bayar cicilan untuk utang tanpa uang masuk | Berkurang | Pengeluaran cicilan belanja |
| Buat piutang tanpa mencentang kotak | Tetap | Belum ada mutasi |
| Tabungan & Investasi | Berkurang | Alokasi tabungan, terpisah dari belanja |
| Sosial & Keluarga | Berkurang | Pengeluaran |

- Untuk paylater, gunakan opsi tanpa uang masuk bila belanjanya belum dicatat. Mencatat belanja yang sama secara manual lalu mencatat cicilannya sebagai pengeluaran akan menghitung belanja dua kali.
- Ketuk pembayaran di Beranda untuk mengubah nominal, tanggal, dompet, atau deskripsi. Menghapus pembayaran mengembalikan progres. Mengubah jumlah pokok pinjaman dilakukan dari kartu pinjaman. Untuk membatalkan pinjaman yang memiliki pembayaran terhubung, batalkan dahulu pembayaran terkait. Pembatalan pinjaman dengan pencairan juga membatalkan mutasi awal.
- **Data lama** tetap tersimpan. Pembayaran otomatis lama dikenali melalui sumbernya. Karena ID pinjaman belum direkam, pembayaran lama ditampilkan terpisah di Ikhtisar dan belum terhubung ke kartu tertentu. Untuk paylater lama, edit kartu utang dan centang opsi pengeluaran terlebih dahulu. Lalu ketuk pembayaran lama di Beranda, pilih pinjaman yang sesuai, dan simpan. Hubungkan hanya jika pembayaran itu sudah termasuk dalam progres lama. Aplikasi menghitung selisih saat diedit. Jika ragu, biarkan tanpa tautan. Perubahan pada transaksi tanpa tautan tidak mengubah progres.
- Lewat **Lainnya → Kategori**, buat atau edit kategori untuk memilih kelompok baru. Akun yang sudah punya kategori tetap memakai daftar lama. Kategori otomatis seperti **Bayar Hutang** muncul saat sudah digunakan. Mengubah kelompok kategori juga memengaruhi laporan transaksi manual terdahulu. Memilih kategori utang secara manual hanya mencatat mutasi, tanpa menautkan kartu pinjaman.
- Beranda menghitung seluruh uang masuk dan keluar dari transaksi. Ikhtisar memisahkan pendapatan dan belanja dari tabungan, utang, dan piutang. Perbandingan, grafik harian, dan anggaran memakai dasar yang sama. Transfer internal dan penyesuaian saldo terpisah dari kedua hitungan tersebut.
- Simpan transaksi, pembayaran, transfer, koreksi saldo, serta ekspor saat online agar versi data dapat diperiksa di server. Jika formulir sudah kedaluwarsa, tutup dan buka kembali. Menyimpan transaksi juga memperbarui versi dompet di Firestore.

## Excel dan riwayat

Di **Lainnya → Ekspor ke Excel** ada tujuh sheet. Kolom **Tipe** pada Transaksi mengikuti format lama untuk arah uang. Gunakan kolom **Ikhtisar** dan sheet **Ringkasan Bulanan** untuk menghitung pendapatan serta pengeluaran.

**Transfer** berisi mutasi antardompet. **Penyesuaian Saldo** mencatat tanggal, jam, nama dompet saat diubah, saldo sebelum dan sesudah, serta selisih. Koreksi hanya terlihat di Excel. Mengganti nama atau ikon saja tidak menghasilkan koreksi. Versi lama tidak menyimpan riwayat koreksi sehingga riwayat tersebut tidak bisa direkonstruksi. Kategori lama yang telanjur terhapus tidak dipulihkan.

Impor hanya membaca sheet **Transaksi**. Baris otomatis pinjaman, baris yang ambigu atau tidak valid, dan transaksi yang sudah cocok dengan data tersimpan dilewati dengan keterangan. Pencocokan memakai tipe, nominal, waktu hingga menit, kategori, dompet, dan deskripsi. Cek daftar yang dilewati jika ada transaksi sah yang kebetulan identik. File Excel merupakan laporan dan sarana impor transaksi biasa, bukan cadangan lengkap seluruh Firestore.

## Pengujian dan batas pemeriksaan

- `npm test` menjalankan 10 tes lokal untuk perhitungan, tanggal, kategori duplikat dan baca ulang Excel.
- `npm run test:firestore` menjalankan 8 tes integrasi. Tes ini opsional saat deploy dan hanya menggunakan emulator Firestore lokal di `127.0.0.1:8799` dengan ID proyek `demo-duetku`. Untuk mengulanginya dengan JAR emulator Firestore 1.19.8 dan Java 21, jalankan `java -jar cloud-firestore-emulator-v1.19.8.jar --host 127.0.0.1 --port 8799 --project_id demo-duetku --rules firestore.rules` di terminal terpisah.
- Pengujian Chromium memakai data contoh, sesi pengguna simulasi dan emulator. Tampilan diperiksa pada lebar 320, 375, 390, 768, dan 1280 piksel. Login Google sebenarnya, data Firestore produksi, perangkat HP fisik, dan deployment Vercel tidak digunakan.
- Pembaruan dependensi meliputi Vite, React Router dan SheetJS 0.20.3 dari CDN resmi. Lockfile menyimpan URL dan integritas paket. Dua override membatasi versi dependensi turunan Firestore dan Workbox. Instalasi memerlukan akses ke registry npm dan cdn.sheetjs.com. Hasil audit npm hanya mencakup advisori yang dikenali audit tersebut.
