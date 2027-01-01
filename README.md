# XRIXZ DIGITAL MARKETPLACE

Marketplace produk digital berbasis Node.js + Express + SQLite.

## Persyaratan
- Node.js 20 atau lebih baru
- npm

## Instalasi lokal
1. Extract ZIP.
2. Buka terminal pada folder project.
3. Install dependency:
   ```bash
   npm install
   ```
4. Salin `.env.example` menjadi `.env`.
5. Ubah `SESSION_SECRET`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD`.
6. Jalankan:
   ```bash
   npm start
   ```
7. Buka `http://localhost:3000`.

## Login admin pertama
Akun admin dibuat otomatis saat server pertama kali berjalan berdasarkan:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`

Ganti password default sebelum deploy. Jika akun admin sudah terbuat, mengubah `.env` tidak otomatis mengganti password di database.

## Pengaturan QRIS
Isi `QRIS_IMAGE_URL` pada `.env` dengan URL gambar QRIS yang dapat diakses publik. Kosongkan jika belum tersedia. Pembayaran saat ini manual: pelanggan upload bukti, admin memeriksa lalu mengubah status menjadi `paid`.

## Menambahkan file produk untuk di-download
1. Letakkan file digital (misalnya `template.zip`) ke folder `uploads/`.
2. Pada tambah produk, isi kolom "Nama file digital untuk download" dengan nama file persis, misalnya `template.zip`.
3. Setelah admin mengubah status pesanan menjadi `paid`, pelanggan dapat mengunduh file dari halaman pesanan? (link unduhan dapat dikembangkan pada halaman detail pesanan; endpoint aman tersedia di `/downloads/:orderId/:productId`).

Catatan: file produk dan file bukti pembayaran sama-sama disimpan di `uploads/`. Pastikan folder ini persisten pada server.

## Deploy
Aplikasi membutuhkan penyimpanan disk persisten karena database SQLite, session SQLite, dan file upload disimpan di disk.
- Deploy ke VPS atau platform yang menyediakan persistent disk.
- Set build command: `npm install`
- Set start command: `npm start`
- Set environment variables dari `.env.example`.
- Set `NODE_ENV=production`, `SESSION_SECRET` yang kuat, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD`.
- Pastikan persistent disk terpasang dan `DATABASE_PATH`, `UPLOAD_DIR`, serta folder `./data` mengarah ke disk tersebut.

Untuk Render, pasang Persistent Disk dan arahkan `DATABASE_PATH` serta `UPLOAD_DIR` ke mount path, misalnya `/var/data/marketplace.sqlite` dan `/var/data/uploads`. Pastikan folder `/var/data/uploads` dibuat otomatis oleh aplikasi.

## Catatan keamanan dan operasional
- Jangan pernah commit file `.env`.
- Gunakan HTTPS pada production.
- Buat backup rutin file SQLite dan folder uploads.
- Upload dibatasi 5 MB per file.
- Format gambar: JPG, PNG, WEBP. Bukti pembayaran juga menerima PDF.
- Fitur ini adalah fondasi marketplace. Belum ada payment gateway otomatis, email notification, CSRF token, rate limiting, maupun integrasi cloud storage.
