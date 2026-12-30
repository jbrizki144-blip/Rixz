import { Router } from 'express';
import crypto from 'node:crypto';
import { db, upload, must, safeName } from './db.js';
import config from './config.js';
import { buatPanel, buatVps } from './provision.js';
import { layout, esc, rp } from './views.js';

const r = Router();
const tries = new Map();
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest();

r.get('/login', (req, res) => res.send(layout('Login Admin', `<form class="box" method="post">
<h1>🔐 Admin</h1><input type="email" name="email" placeholder="Email admin" required><input type="password" name="password" placeholder="Password" required><button>Masuk</button></form>`)));

r.post('/login', (req, res) => {
  const t = tries.get(req.ip);
  const n = t && Date.now() - t.at < 900000 ? t.n : 0;
  if (n >= 5) return res.status(429).send('Terlalu banyak percobaan. Coba 15 menit lagi.');
  const { email, password } = config.admin;
  if (password.length < 10 || !crypto.timingSafeEqual(hash(`${req.body.email}\n${req.body.password}`), hash(`${email}\n${password}`))) {
    tries.set(req.ip, { n: n + 1, at: Date.now() });
    return res.redirect('/admin/login');
  }
  res.cookie('admin', String(Date.now() + 86400000), { signed: true, httpOnly: true, sameSite: 'strict', maxAge: 86400000 });
  res.redirect('/admin');
});

r.use((req, res, next) => Number(req.signedCookies.admin) > Date.now() ? next() : res.redirect('/admin/login'));

r.get('/', async (req, res) => {
  const products = must(await db.from('products').select('*').order('created_at', { ascending: false }));
  const orders = must(await db.from('orders').select('*').order('created_at', { ascending: false }).limit(100));
  const orderBox = (o) => `<div class="box"><h3>${esc(o.name)} (${rp(o.price)})</h3>
<p>${esc(o.email)}<br>${esc(o.buyer)}, WA ${esc(o.wa)}<br>Kode: ${o.code}<br>Status: <b>${o.status}</b></p>
<a href="/admin/bukti/${o.code}" target="_blank">Lihat bukti bayar</a>
${o.status === 'menunggu' ? `<form method="post" action="/admin/order/${o.code}">
<button name="aksi" value="setuju">Setujui</button> <button class="red" name="aksi" value="tolak">Tolak</button></form>` : ''}
${o.type === 'akun' && o.status === 'lunas' ? `<form method="post" action="/admin/kode/${o.code}">
${o.wants_code ? '<p>🔔 Pembeli minta kode verifikasi</p>' : ''}
<input name="kode" placeholder="Kode verifikasi" value="${esc(o.verif_code)}" required><button>Kirim kode</button></form>` : ''}</div>`;

  res.send(layout('Admin', `<h1>Menu Admin</h1>${req.query.msg ? `<p class="box">${esc(req.query.msg)}</p>` : ''}
<div class="grid">
<form class="box" method="post" action="/admin/script" enctype="multipart/form-data"><h2>📜 Restock SC</h2>
<input name="name" placeholder="Nama" required><textarea name="description" placeholder="Deskripsi"></textarea>
<input name="price" type="number" min="0" placeholder="Harga" required><input name="file" type="file" required><button>Upload script</button></form>
<form class="box" method="post" action="/admin/akun"><h2>👑 Restock akun</h2>
<select name="product_id"><option value="">Produk baru</option>${products.filter((p) => p.type === 'akun').map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
<input name="name" placeholder="Nama (produk baru)"><textarea name="description" placeholder="Deskripsi"></textarea>
<input name="price" type="number" min="0" placeholder="Harga (produk baru)">
<textarea name="list" placeholder="email|password (satu akun per baris)" required></textarea><button>Tambah stok</button></form></div>
<h2>Pesanan</h2><div class="grid">${orders.map(orderBox).join('') || '<p>Belum ada pesanan.</p>'}</div>
<h2>Produk</h2>${products.map((p) => `<form class="box row" method="post" action="/admin/hapus/${p.id}"><span>${esc(p.name)} (${p.type})</span><button class="red">Hapus</button></form>`).join('') || '<p>Belum ada produk.</p>'}`));
});

const back = (res, msg) => res.redirect('/admin?msg=' + encodeURIComponent(msg));

r.post('/script', upload.single('file'), async (req, res) => {
  const { name, description, price } = req.body;
  if (!req.file) return back(res, 'File belum dipilih');
  const path = `${crypto.randomUUID()}-${safeName(req.file.originalname)}`;
  must(await db.storage.from('files').upload(path, req.file.buffer, { contentType: 'application/octet-stream' }));
  must(await db.from('products').insert({ type: 'script', name, description, price: Number(price), file_path: path, file_name: safeName(req.file.originalname) }));
  back(res, 'Script berhasil diupload');
});

r.post('/akun', async (req, res) => {
  const { product_id, name, description, price, list } = req.body;
  const rows = list.split('\n').map((l) => l.trim()).filter((l) => l.includes('|'))
    .map((l) => { const [email, ...p] = l.split('|'); return { email, password: p.join('|') }; });
  if (!rows.length || (!product_id && (!name || !price))) return back(res, 'Data belum lengkap');
  const id = product_id || must(await db.from('products')
    .insert({ type: 'akun', name, description, price: Number(price) }).select('id').single()).id;
  must(await db.from('accounts').insert(rows.map((a) => ({ ...a, product_id: id }))));
  back(res, `${rows.length} akun ditambahkan`);
});

r.post('/order/:code', async (req, res) => {
  const { code } = req.params;
  const status = req.body.aksi === 'setuju' ? 'lunas' : 'ditolak';
  const o = must(await db.from('orders').update({ status })
    .eq('code', code).eq('status', 'menunggu').select().maybeSingle());
  if (!o) return back(res, 'Pesanan sudah diproses');
  if (status === 'lunas' && o.type === 'akun') {
    const a = must(await db.from('accounts').select('id').eq('product_id', o.ref).is('order_code', null).limit(1).maybeSingle());
    const got = a && must(await db.from('accounts').update({ order_code: code }).eq('id', a.id).is('order_code', null).select());
    if (!got?.length) {
      must(await db.from('orders').update({ status: 'menunggu' }).eq('code', code));
      return back(res, 'Stok akun habis, tambah stok dulu');
    }
  }
  if (status === 'lunas' && ['panel', 'vps'].includes(o.type)) {
    try {
      const paket = config[o.type === 'vps' ? 'paketVps' : 'panel'].find((x) => x.id === o.ref);
      if (!paket) throw new Error('Paket tidak ada di config.js');
      const delivery = await (o.type === 'vps' ? buatVps : buatPanel)(o, paket);
      must(await db.from('orders').update({ delivery }).eq('code', code));
    } catch (e) {
      must(await db.from('orders').update({ status: 'menunggu' }).eq('code', code));
      return back(res, 'Gagal membuat: ' + e.message);
    }
  }
  back(res, 'Pesanan diperbarui');
});

r.post('/kode/:code', async (req, res) => {
  must(await db.from('orders').update({ verif_code: req.body.kode, wants_code: false }).eq('code', req.params.code));
  back(res, 'Kode terkirim');
});

r.get('/bukti/:code', async (req, res) => {
  const o = must(await db.from('orders').select('proof').eq('code', req.params.code).single());
  res.redirect(must(await db.storage.from('proofs').createSignedUrl(o.proof, 60)).signedUrl);
});

r.post('/hapus/:id', async (req, res) => {
  const p = must(await db.from('products').select('file_path').eq('id', req.params.id).single());
  must(await db.from('products').delete().eq('id', req.params.id));
  if (p.file_path) await db.storage.from('files').remove([p.file_path]);
  back(res, 'Produk dihapus');
});

export default r;
