import { Router } from 'express';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import config from './config.js';
import { db, must } from './db.js';
import { layout, esc } from './views.js';

const r = Router();
const mail = nodemailer.createTransport({ service: 'gmail', auth: config.smtp });
const scrypt = (p, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(p, salt, 32).toString('hex')}`;
const cocok = (p, h) => crypto.timingSafeEqual(Buffer.from(scrypt(p, h.split(':')[0])), Buffer.from(h));
const getUser = async (email) => must(await db.from('users').select('*').eq('email', email).maybeSingle());
const norm = (e) => String(e || '').trim().toLowerCase();
const form = (title, action, fields, msg = '') => layout(title, `<form class="box" method="post" action="${action}"><h1>${title}</h1>
${msg ? `<p><b>${esc(msg)}</b></p>` : ''}${fields}</form>`);
const login = `<input name="email" type="email" placeholder="Email" required><input name="password" type="password" minlength="8" placeholder="Password" required>`;
const masuk = (msg) => form('Masuk', '/masuk', `${login}<button>Masuk</button><p><a href="/daftar">Belum punya akun? Daftar</a></p>`, msg);
const daftar = (msg) => form('Daftar', '/daftar', `${login}<button>Kirim kode ke email</button>`, msg);
const verif = (email, msg) => form('Verifikasi email', '/verifikasi', `<input type="hidden" name="email" value="${esc(email)}">
<p>Kode dikirim ke ${esc(email)}</p><input name="code" inputmode="numeric" placeholder="6 digit kode" required><button>Verifikasi</button>`, msg);
const session = (res, email) => res.cookie('user', JSON.stringify([email, Date.now() + 7 * 864e5]),
  { signed: true, httpOnly: true, sameSite: 'strict', maxAge: 7 * 864e5 });

export function wajibLogin(req, res, next) {
  try {
    const [email, exp] = JSON.parse(req.signedCookies.user);
    if (exp > Date.now()) { req.user = email; return next(); }
  } catch { /* belum login */ }
  res.redirect('/masuk');
}

r.get('/masuk', (req, res) => res.send(masuk()));
r.get('/daftar', (req, res) => res.send(daftar()));

r.post('/daftar', async (req, res) => {
  const email = norm(req.body.email), password = String(req.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return res.send(daftar('Email atau password tidak valid (min. 8 karakter)'));
  const u = await getUser(email);
  if (u?.verified) return res.send(masuk('Email sudah terdaftar, silakan masuk'));
  if (u && u.expires - Date.now() > 9 * 60000) return res.send(verif(email, 'Tunggu 1 menit sebelum minta kode baru'));
  const code = String(crypto.randomInt(100000, 1000000));
  must(await db.from('users').upsert({ email, password: scrypt(password), code, expires: Date.now() + 600000, tries: 0 }));
  await mail.sendMail({ from: `"${config.nama}" <${config.smtp.user}>`, to: email, subject: 'Kode verifikasi', text: `Kode kamu: ${code} (berlaku 10 menit)` });
  res.send(verif(email));
});

r.post('/verifikasi', async (req, res) => {
  const email = norm(req.body.email);
  const u = await getUser(email);
  if (!u?.code || u.expires < Date.now() || u.tries >= 5) return res.send(daftar('Kode hangus, daftar ulang untuk kode baru'));
  if (u.code !== String(req.body.code).trim()) {
    must(await db.from('users').update({ tries: u.tries + 1 }).eq('email', email));
    return res.send(verif(email, 'Kode salah'));
  }
  must(await db.from('users').update({ verified: true, code: null }).eq('email', email));
  session(res, email);
  res.redirect('/');
});

const gagal = new Map();
r.post('/masuk', async (req, res) => {
  const email = norm(req.body.email);
  const g = gagal.get(email);
  const n = g && Date.now() - g.at < 900000 ? g.n : 0;
  if (n >= 5) return res.send(masuk('Terlalu banyak percobaan, coba 15 menit lagi'));
  const u = await getUser(email);
  if (!u?.verified || !cocok(String(req.body.password || ''), u.password)) {
    gagal.set(email, { n: n + 1, at: Date.now() });
    return res.send(masuk('Email atau password salah'));
  }
  session(res, email);
  res.redirect('/');
});

r.post('/keluar', (req, res) => res.clearCookie('user').redirect('/'));
export default r;
