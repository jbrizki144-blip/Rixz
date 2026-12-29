require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const ejs = require('ejs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 10717;
const HOST = process.env.HOST || '0.0.0.0';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const BASE_URL = `http://${HOST}:${PORT}`;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// ==================== TEMPLATES (inline EJS) ====================
const HEAD = `
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:url" content="${BASE_URL}">
<title><%= title || 'JASAOTP' %></title>
<style>
  *{box-sizing:border-box;font-family:'Segoe UI',system-ui,sans-serif}
  body{margin:0;background:linear-gradient(135deg,#667eea,#764ba2);min-height:100vh;color:#222}
  .wrap{max-width:1000px;margin:24px auto;padding:0 16px}
  h1{color:#fff;text-align:center;text-shadow:0 3px 0 rgba(0,0,0,.3)}
  .card{background:#fff;border-radius:20px;padding:20px;margin-bottom:16px;
    box-shadow:0 12px 30px rgba(0,0,0,.25),0 4px 0 #cbd5e1;
    transform:perspective(800px) rotateX(0);transition:.25s}
  .card:hover{transform:perspective(800px) rotateX(2deg) translateY(-4px)}
  input,button,select{padding:10px 12px;border-radius:12px;border:2px solid #e2e8f0;font-size:14px}
  button{background:linear-gradient(180deg,#facc15,#eab308);border:none;font-weight:700;
    cursor:pointer;box-shadow:0 4px 0 #a16207}
  button:active{transform:translateY(3px);box-shadow:0 1px 0 #a16207}
  .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
  .stat{background:#f8fafc;border-radius:14px;padding:12px;text-align:center}
  .stat b{display:block;font-size:20px;color:#4f46e5}
  table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}
  th,td{padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:left}
  .msg{background:#dcfce7;color:#166534;padding:10px;border-radius:10px;margin-bottom:12px}
  .logout{float:right;background:#ef4444;color:#fff;border:none;padding:8px 14px;border-radius:10px;cursor:pointer}
  .sidebar{background:#fff;border-radius:20px;padding:16px;box-shadow:0 12px 30px rgba(0,0,0,.25),0 4px 0 #cbd5e1}
  .sidebar ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .sidebar li a{display:block;padding:8px;border-radius:10px;text-decoration:none;color:#4f46e5;
    background:#f8fafc;transition:.15s}
  .sidebar li a:hover{background:#eef2ff;transform:translateY(-2px)}
</style>
`;

const LOGIN_TPL = `<!DOCTYPE html>
<html lang="id"><head>${HEAD.replace('<%= title || \'JASAOTP\' %>','Login')}</head>
<body>
<div class="wrap" style="max-width:360px;margin-top:80px">
  <div class="card">
    <h2 style="text-align:center;color:#4f46e5;margin-top:0">🔐 Login</h2>
    <form method="POST" action="/login">
      <input name="username" placeholder="Username" required style="width:100%">
      <input name="password" type="password" placeholder="Password" required style="width:100%;margin-top:8px">
      <button type="submit" style="width:100%;margin-top:12px">Masuk</button>
    </form>
    <% if (error) { %><p style="color:#dc2626;text-align:center"><%= error %></p><% } %>
  </div>
</div>
</body></html>`;

const ADMIN_TPL = `<!DOCTYPE html>
<html lang="id"><head>${HEAD.replace('<%= title || \'JASAOTP\' %>','Admin JASAOTP')}</head>
<body>
<div class="wrap">
  <h1>🛠️ Admin JASAOTP</h1>
  <form method="POST" action="/logout"><button class="logout">Logout</button></form>
  <% if (msg) { %><div class="msg"><%= msg %></div><% } %>

  <div class="card">
    <h3>💸 Add Saldo</h3>
    <form method="POST" action="/admin/saldo" class="row">
      <input name="user_id" placeholder="User ID" style="width:100px" required>
      <input name="amount" type="number" placeholder="Nominal" style="width:140px" required>
      <input type="hidden" name="type" value="add">
      <input name="note" placeholder="Catatan" style="flex:1">
      <button type="submit">Tambah</button>
    </form>
  </div>

  <div class="card">
    <h3>💸 Kurangi Saldo</h3>
    <form method="POST" action="/admin/saldo" class="row">
      <input name="user_id" placeholder="User ID" style="width:100px" required>
      <input name="amount" type="number" placeholder="Nominal" style="width:140px" required>
      <input type="hidden" name="type" value="reduce">
      <input name="note" placeholder="Catatan" style="flex:1">
      <button type="submit">Kurangi</button>
    </form>
  </div>

  <div class="card">
    <h3>🎟️ Kode Redeem</h3>
    <form method="POST" action="/admin/redeem" class="row">
      <input name="code" placeholder="KODE" style="width:140px" required>
      <input name="amount" type="number" placeholder="Nominal" style="width:140px" required>
      <button type="submit">Buat</button>
    </form>
    <table>
      <thead><tr><th>Kode</th><th>Nominal</th><th>Dipakai</th></tr></thead>
      <tbody>
        <% redeems.forEach(r => { %>
          <tr><td><%= r.code %></td><td>Rp<%= r.amount.toLocaleString('id-ID') %></td><td><%= r.used_by ? '✅' : '❌' %></td></tr>
        <% }) %>
      </tbody>
    </table>
  </div>

  <div class="card">
    <h3>📊 Statistik</h3>
    <div class="stats">
      <div class="stat"><b><%= stats.totalUser %></b>Total User</div>
      <div class="stat"><b>Rp<%= stats.totalSaldo.toLocaleString('id-ID') %></b>Saldo Beredar</div>
      <div class="stat"><b><%= stats.totalTrx %></b>Total Trx</div>
      <div class="stat"><b><%= stats.todayTrx %></b>Trx Hari Ini</div>
    </div>
  </div>

  <div class="card">
    <h3>🔧 Maintenance</h3>
    <form method="POST" action="/admin/maintenance" class="row">
      <select name="on">
        <option value="1" <%= maintenance ? 'selected' : '' %>>ON</option>
        <option value="0" <%= !maintenance ? 'selected' : '' %>>OFF</option>
      </select>
      <button type="submit">Simpan</button>
      <span>Status sekarang: <b><%= maintenance ? 'ON' : 'OFF' %></b></span>
    </form>
  </div>

  <div class="card">
    <h3>📢 Broadcast</h3>
    <form method="POST" action="/admin/broadcast" class="row">
      <input name="title" placeholder="Judul" style="width:180px" required>
      <input name="message" placeholder="Pesan" style="flex:1" required>
      <button type="submit">Kirim</button>
    </form>
    <% broadcasts.forEach(b => { %>
      <div style="padding:6px;border-bottom:1px solid #eee"><b><%= b.title %></b> — <%= b.message %></div>
    <% }) %>
  </div>

  <div class="card">
    <h3>👥 Daftar User</h3>
    <table>
      <thead><tr><th>ID</th><th>Username</th><th>Email</th><th>Saldo</th><th>Role</th></tr></thead>
      <tbody>
        <% users.forEach(u => { %>
          <tr>
            <td><%= u.id %></td>
            <td><%= u.username %></td>
            <td><%= u.email %></td>
            <td>Rp<%= u.saldo.toLocaleString('id-ID') %></td>
            <td><%= u.role %></td>
          </tr>
        <% }) %>
      </tbody>
    </table>
  </div>
</div>
</body></html>`;

const USER_TPL = `<!DOCTYPE html>
<html lang="id"><head>${HEAD.replace('<%= title || \'JASAOTP\' %>','Dashboard')}</head>
<body>
<div class="wrap">
  <h1>👤 Dashboard</h1>
  <div class="card">
    <h3>Halo, <%= user.username %></h3>
    <p>Saldo: <b>Rp<%= user.saldo.toLocaleString('id-ID') %></b></p>
    <% if (maintenance) { %><p style="color:#dc2626"><b>⚠️ Mode Maintenance aktif</b></p><% } %>
  </div>

  <div class="card">
    <h3>📢 Broadcast</h3>
    <% if (broadcasts.length === 0) { %><p>Belum ada pengumuman.</p><% } %>
    <% broadcasts.forEach(b => { %>
      <div style="padding:6px;border-bottom:1px solid #eee"><b><%= b.title %></b> — <%= b.message %></div>
    <% }) %>
  </div>

  <div class="sidebar">
    <h3>Menu</h3>
    <ul>
      <li><a href="/user">Dashboard</a></li>
      <li><a href="/user/beli-nomor">Beli Nomor</a></li>
      <li><a href="/user/email-gmail">Email & Gmail</a></li>
      <li><a href="/user/suntik-sosmed">Suntik Sosmed</a></li>
      <li><a href="/user/aplikasi-premium">Aplikasi Premium</a></li>
      <li><a href="/user/telegram">Telegram Siap Pakai</a></li>
      <li><a href="/user/shopee">Shopee Siap Pakai</a></li>
      <li><a href="/user/otp-wa">OTP via WhatsApp</a></li>
      <li><a href="/user/marketplace">Marketplace Akun</a></li>
      <li><a href="/user/topup-game">Topup Game</a></li>
      <li><a href="/user/pulsa-data">Pulsa & Data</a></li>
      <li><a href="/user/tagihan">Tagihan</a></li>
      <li><a href="/user/voucher">Voucher</a></li>
      <li><a href="/user/deposit">Deposit</a></li>
      <li><a href="/user/riwayat-deposit">Riwayat Deposit</a></li>
      <li><a href="/user/mutasi-saldo">Mutasi Saldo</a></li>
      <li><a href="/user/riwayat-order">Riwayat Order</a></li>
      <li><a href="/user/merchant-qris">Merchant QRIS</a></li>
      <li><a href="/user/referral">Referral</a></li>
      <li><a href="/user/riwayat-komisi">Riwayat Komisi</a></li>
      <li><a href="/user/poin-misi">Poin & Misi</a></li>
      <li><a href="/user/undian">Undian Tahun Baru</a></li>
      <li><a href="/user/profil">Profil</a></li>
      <li><a href="/user/tiket">Tiket Bantuan</a></li>
      <li><a href="/user/toko-saya">Toko Saya</a></li>
      <li><a href="/user/informasi">Informasi</a></li>
      <li><a href="/user/blog">Blog</a></li>
      <li><a href="/user/ketentuan">Ketentuan Layanan</a></li>
      <li><a href="/user/api-docs">API Docs</a></li>
      <li><a href="/user/workflow">Workflow Live</a></li>
      <li><a href="/user/download-apk">Download APK</a></li>
      <li><a href="/user/script-bot">Script Bot</a></li>
      <li><a href="/user/payment-gateway">Payment Gateway</a></li>
      <li><a href="/user/grup-wa">Grup WhatsApp</a></li>
    </ul>
    <form method="POST" action="/logout" style="margin-top:12px">
      <button type="submit" style="background:#ef4444;color:#fff;box-shadow:0 4px 0 #991b1b">Keluar</button>
    </form>
  </div>
</div>
</body></html>`;

function render(res, tpl, data) {
  res.send(ejs.render(tpl, data));
}

// ==================== AUTH ====================
function requireAuth(roles = ['admin']) {
  return (req, res, next) => {
    const token = req.cookies.token;
    if (!token) return res.redirect('/login');
    try {
      const p = jwt.verify(token, JWT_SECRET);
      if (!roles.includes(p.role)) return res.status(403).send('Akses ditolak');
      req.user = p;
      next();
    } catch { res.redirect('/login'); }
  };
}

// ==================== ROUTES ====================
app.get('/login', (req, res) => render(res, LOGIN_TPL, { error: null }));

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(username);
  if (!u || !bcrypt.compareSync(password, u.password))
    return render(res, LOGIN_TPL, { error: 'Username / password salah' });
  if (!u.is_active) return render(res, LOGIN_TPL, { error: 'Akun nonaktif' });
  const token = jwt.sign({ id: u.id, username: u.username, role: u.role }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, maxAge: 7*24*3600*1000 });
  res.redirect(u.role === 'admin' ? '/admin' : '/user');
});

app.post('/logout', (req, res) => { res.clearCookie('token'); res.redirect('/login'); });

// ---------- ADMIN ----------
app.get('/admin', requireAuth(['admin']), (req, res) => {
  const stats = {
    totalUser: db.prepare("SELECT COUNT(*) c FROM users WHERE role='user'").get().c,
    totalSaldo: db.prepare("SELECT COALESCE(SUM(saldo),0) s FROM users WHERE role='user'").get().s,
    totalTrx: db.prepare("SELECT COUNT(*) c FROM mutations").get().c,
    todayTrx: db.prepare("SELECT COUNT(*) c FROM mutations WHERE date(created_at)=date('now')").get().c,
  };
  const users = db.prepare("SELECT id,username,email,role,saldo,is_active FROM users ORDER BY id DESC LIMIT 100").all();
  const redeems = db.prepare("SELECT * FROM redeem_codes ORDER BY id DESC LIMIT 50").all();
  const broadcasts = db.prepare("SELECT * FROM broadcasts ORDER BY id DESC LIMIT 20").all();
  const maintenance = db.prepare("SELECT value FROM settings WHERE key='maintenance'").get()?.value === '1';
  render(res, ADMIN_TPL, { stats, users, redeems, broadcasts, maintenance, msg: req.query.msg || null });
});

app.post('/admin/saldo', requireAuth(['admin']), (req, res) => {
  const { user_id, amount, type, note } = req.body;
  const amt = parseInt(amount, 10);
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(user_id);
  if (!u || !amt || amt <= 0) return res.redirect('/admin?msg=Data tidak valid');
  if (type === 'reduce' && u.saldo < amt) return res.redirect('/admin?msg=Saldo user kurang');
  const delta = type === 'add' ? amt : -amt;
  db.prepare('UPDATE users SET saldo = saldo + ? WHERE id=?').run(delta, user_id);
  db.prepare('INSERT INTO mutations (user_id,type,amount,note,by_admin) VALUES (?,?,?,?,?)')
    .run(user_id, type, amt, note || '-', req.user.username);
  res.redirect('/admin?msg=Saldo berhasil diupdate');
});

app.post('/admin/redeem', requireAuth(['admin']), (req, res) => {
  const { code, amount } = req.body;
  const amt = parseInt(amount, 10);
  if (!code || !amt) return res.redirect('/admin?msg=Kode & nominal wajib');
  try {
    db.prepare('INSERT INTO redeem_codes (code,amount) VALUES (?,?)').run(code.toUpperCase(), amt);
    res.redirect('/admin?msg=Kode redeem dibuat');
  } catch { res.redirect('/admin?msg=Kode sudah ada'); }
});

app.post('/admin/maintenance', requireAuth(['admin']), (req, res) => {
  const on = req.body.on === '1';
  db.prepare("UPDATE settings SET value=? WHERE key='maintenance'").run(on ? '1' : '0');
  res.redirect('/admin?msg=Maintenance ' + (on?'ON':'OFF'));
});

app.post('/admin/broadcast', requireAuth(['admin']), (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) return res.redirect('/admin?msg=Judul & pesan wajib');
  db.prepare('INSERT INTO broadcasts (title,message) VALUES (?,?)').run(title, message);
  res.redirect('/admin?msg=Broadcast terkirim');
});

// ---------- USER ----------
app.get('/user', requireAuth(['user','admin']), (req, res) => {
  const u = db.prepare('SELECT id,username,email,role,saldo FROM users WHERE id=?').get(req.user.id);
  const bcasts = db.prepare('SELECT * FROM broadcasts ORDER BY id DESC LIMIT 10').all();
  const maintenance = db.prepare("SELECT value FROM settings WHERE key='maintenance'").get()?.value === '1';
  render(res, USER_TPL, { user: u, broadcasts: bcasts, maintenance });
});

// Placeholder semua menu user (urutan tidak diacak)
const USER_MENUS = [
  'beli-nomor','email-gmail','suntik-sosmed','aplikasi-premium','telegram',
  'shopee','otp-wa','marketplace','topup-game','pulsa-data','tagihan','voucher',
  'deposit','riwayat-deposit','mutasi-saldo','riwayat-order','merchant-qris',
  'referral','riwayat-komisi','poin-misi','undian','profil','tiket','toko-saya',
  'informasi','blog','ketentuan','api-docs','workflow','download-apk','script-bot',
  'payment-gateway','grup-wa'
];
USER_MENUS.forEach(slug => {
  app.get('/user/' + slug, requireAuth(['user','admin']), (req, res) => {
    res.send(`<!DOCTYPE html><html><head>${HEAD.replace('<%= title || \'JASAOTP\' %>', slug)}</head>
    <body><div class="wrap"><div class="card"><h3>${slug.replace(/-/g,' ').toUpperCase()}</h3>
    <p>Menu ini belum diimplementasikan.</p>
    <a href="/user">← Kembali ke Dashboard</a></div></div></body></html>`);
  });
});

app.get('/', (req, res) => res.redirect('/login'));

// ==================== LISTEN ====================
app.listen(PORT, HOST, () => {
  console.log(`Server jalan di ${BASE_URL}`);
});
