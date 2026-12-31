# RIXZ MARKET — Node.js + Supabase

## Menjalankan di server/VPS
1. Upload dan extract project.
2. Salin `.env.example` menjadi `.env`.
3. Isi `SUPABASE_SECRET_KEY` dengan secret key lengkap dari Supabase (jangan bagikan atau commit file `.env`).
4. Jalankan `npm install` lalu `npm start`.
5. Server listen pada `0.0.0.0:10717`.
6. Pastikan firewall/security group membuka TCP port `10717`. Jika IP server ini memang milik VPS kamu, alamat aksesnya `http://160.19.167.234:10717`.

## Supabase
- URL dan publishable key sudah diisi dari konfigurasi yang kamu kirim.
- Secret key sengaja berupa placeholder karena nilai yang kamu kirim disamarkan.
- Auth memakai Supabase Auth; aktifkan Email provider di Supabase Authentication.
- Jika Confirm email aktif, user harus klik link konfirmasi sebelum bisa login.
- `@supabase/server` dan `@supabase/supabase-js` disertakan sebagai dependency. API Express memakai Supabase Auth server-side.

## Catatan deploy
Konfigurasi IP:port ini untuk VPS/server Node.js yang berjalan terus. Vercel tidak memberi jaminan alamat IP publik dan port tetap seperti VPS; gunakan domain/VPS untuk alamat `160.19.167.234:10717`.
Checkout masih demo dan belum terhubung payment gateway. Produk masih contoh di file `server.js`.
