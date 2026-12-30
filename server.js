import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import crypto from 'node:crypto';
import config from './config.js';
import { db, must } from './db.js';
import admin from './admin.js';
import auth, { wajibLogin } from './auth.js';
import { vpsInfo } from './provision.js';
import { layout, cards, esc, rp, KAT } from './views.js';

const app = express();
app.use(express.static('public'));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(process.env.COOKIE_SECRET));
app.use('/admin', admin);
app.use(auth);
app.use(['/beli', '/pesanan', '/unduh', '/cek'], wajibLogin);

async function catalog(type) {
  const fromConfig = ['panel', 'vps'].flatMap((t) => config[t === 'vps' ? 'paketVps' : t].map((x) =>
    ({ id: x.id, type: t, name: x.nama, description: x.deskripsi, price: x.harga })));
  const products = must(await db.from('products').select('id,type,name,description,price,file_path'));
  const free = must(await db.from('accounts').select('product_id').is('order_code', null));
  return [...products.map((p) => ({ ...p, stock: free.filter((a) => a.product_id === p.id).length })), ...fromConfig]
    .filter((p) => !type || p.type === type);
}

app.get('/', async (req, res) => res.send(layout('Beranda', `<section class="hero"><div>
<h1>Belanja digital, tinggal scan.</h1><p>Script, panel Pterodactyl, VPS, dan akun premium.</p></div><span class="rocket">🚀</span></section>
<h2>Semua produk</h2>${cards(await catalog())}`)));

app.get('/kategori/:type', async (req, res, next) => {
  const k = Object.hasOwn(KAT, req.params.type) && KAT[req.params.type];
  if (!k) return next();
  res.send(layout(k[1], `<h1>${k[0]} ${k[1]}</h1>${cards(await catalog(req.params.type))}`));
});

const find = async (type, id) => (await catalog(type)).find((p) => p.id === id);

app.get('/beli/:type/:id', async (req, res, next) => {
  const p = await find(req.params.type, req.params.id);
  if (!p) return next();
  const habis = p.type === 'akun' && !p.stock;
  res.send(layout(p.name, `<div class="box"><h1>${esc(p.name)}</h1><p>${esc(p.description)}</p><h2>${rp(p.price)}</h2></div>
${habis ? '<p class="box">Stok habis.</p>' : `<form class="box" method="post" enctype="multipart/form-data">
<h2>Bayar manual</h2>${config.qrisUrl ? `<img class="qr" src="${esc(config.qrisUrl)}" alt="QR pembayaran">` : '<p>QR belum diatur admin.</p>'}
<p>${esc(config.catatanBayar)}</p><input name="buyer" placeholder="Nama kamu" maxlength="60" required>
<input name="wa" placeholder="Nomor WhatsApp" maxlength="20" required><label>Bukti transfer (gambar)</label>
<input type="file" name="proof" accept="image/png,image/jpeg,image/webp" required><button>Kirim pesanan</button></form>`}`));
});

const proofUpload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });
app.post('/beli/:type/:id', proofUpload.single('proof'), async (req, res, next) => {
  const p = await find(req.params.type, req.params.id);
  const { buyer, wa } = req.body;
  if (!p || (p.type === 'akun' && !p.stock)) return next();
  if (!buyer || !wa || !/^image\/(png|jpeg|webp)$/.test(req.file?.mimetype)) return res.status(400).send('Data atau bukti tidak valid');
  const code = crypto.randomBytes(12).toString('hex');
  const proof = `${code}.${req.file.mimetype.split('/')[1]}`;
  must(await db.storage.from('proofs').upload(proof, req.file.buffer, { contentType: req.file.mimetype }));
  must(await db.from('orders').insert({ code, type: p.type, ref: p.id, name: p.name, price: p.price, buyer, wa, proof, email: req.user }));
  res.redirect('/pesanan/' + code);
});

app.get('/cek', async (req, res) => {
  const list = must(await db.from('orders').select('code,name,status').eq('email', req.user).order('created_at', { ascending: false }));
  res.send(layout('Pesanan Saya', `<h1>🔎 Pesanan saya</h1>${list.map((o) => `<p class="box"><a href="/pesanan/${o.code}">${esc(o.name)}</a> (${o.status})</p>`).join('') || '<p class="box">Belum ada pesanan.</p>'}
<form method="post" action="/keluar"><button>Keluar</button></form>`));
});

const getOrder = async (code) => must(await db.from('orders').select('*').eq('code', code).maybeSingle());

app.get('/pesanan/:code', async (req, res, next) => {
  const o = await getOrder(req.params.code);
  if (!o || o.email !== req.user) return next();
  let isi = o.status === 'menunggu' ? '<p>⏳ Menunggu admin cek pembayaran.</p>' : '<p>❌ Pesanan ditolak. Hubungi admin.</p>';
  if (o.status === 'lunas') {
    if (o.type === 'script') isi = `<a class="btn" href="/unduh/${o.code}">⬇️ Download script</a>`;
    else if (o.type === 'akun') {
      const a = must(await db.from('accounts').select('email,password').eq('order_code', o.code).single());
      isi = `<pre>Email: ${esc(a.email)}\nPassword: ${esc(a.password)}</pre>
${o.verif_code ? `<pre>Kode verifikasi: ${esc(o.verif_code)}</pre>` : ''}
${o.wants_code ? '<p>⏳ Menunggu kode dari admin.</p>' : `<form method="post" action="/pesanan/${o.code}/minta-kode"><button>Minta kode verifikasi</button></form>`}`;
    } else isi = `<pre>${esc(o.type === 'vps' ? await vpsInfo(o.delivery) : o.delivery)}</pre>`;
  }
  const wa = config.whatsapp ? `<p><a href="https://wa.me/${esc(config.whatsapp)}">Chat admin</a></p>` : '';
  res.set('Cache-Control', 'no-store').send(layout('Pesanan', `<div class="box"><h1>${esc(o.name)}</h1>
<p>Simpan kode ini:</p><pre>${o.code}</pre>${isi}${wa}<p><a href="/pesanan/${o.code}">🔄 Perbarui status</a></p></div>`));
});

app.post('/pesanan/:code/minta-kode', async (req, res) => {
  must(await db.from('orders').update({ wants_code: true, verif_code: null })
    .eq('code', req.params.code).eq('email', req.user).eq('status', 'lunas').eq('type', 'akun'));
  res.redirect('/pesanan/' + encodeURIComponent(req.params.code));
});

app.get('/unduh/:code', async (req, res, next) => {
  const o = await getOrder(req.params.code);
  if (o?.email !== req.user || o.status !== 'lunas' || o.type !== 'script') return next();
  const p = must(await db.from('products').select('file_path,file_name').eq('id', o.ref).single());
  res.redirect(must(await db.storage.from('files').createSignedUrl(p.file_path, 60, { download: p.file_name })).signedUrl);
});

app.use((req, res) => res.status(404).send(layout('404', '<div class="box center"><h1>Halaman tidak ditemukan</h1><a href="/">Ke beranda</a></div>')));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Terjadi kesalahan. Cek log server.');
});

app.listen(config.port, '0.0.0.0', () => console.log(`${config.nama} jalan di port ${config.port}`));
