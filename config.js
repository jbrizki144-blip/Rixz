export default {
  nama: 'Rixz Marketplace',
  port: 10717,
  qrisUrl: '',          // link gambar QR pembayaran, contoh: 'https://.../qris.png'
  catatanBayar: 'Scan QR, bayar sesuai harga, lalu upload bukti transfer.',
  whatsapp: '',         // contoh: '6281234567890'

  // RAHASIA: jangan bagikan file ini atau upload ke GitHub publik.
  admin: { email: 'jbrizki144@gmail.com', password: 'rixzstr123' },   // isi password minimal 10 karakter
  smtp: { user: '', pass: '' },   // Gmail + App Password, untuk kirim kode
  pterodactyl: { domain: '', apikey: '', nestId: 5, eggId: 15, locationId: 1 },   // Application API key (ptla_...)
  vps: { apikey: '', region: 'sgp1', image: 'ubuntu-24-04-x64' },   // token DigitalOcean

  // Kosong = belum tampil di web. Hapus tanda // untuk menampilkan.
  panel: [
    // { id: 'p1', nama: 'Panel 1GB', deskripsi: 'RAM 1GB, CPU 40%', harga: 2000, ram: 1024, disk: 2048, cpu: 40 },
  ],
  paketVps: [
    // { id: 'v1', nama: 'VPS 2GB', deskripsi: '1 vCPU, 2GB', harga: 150000, size: 's-1vcpu-2gb' },
  ],
};
