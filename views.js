import config from './config.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
export const KAT = {
  script: ['📜', 'Script'], panel: ['🦖', 'Panel Pterodactyl'],
  vps: ['🖥️', 'VPS'], akun: ['👑', 'Akun Premium'],
};

export const layout = (title, body) => `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ${esc(config.nama)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css"></head><body>
<header><a class="logo" href="/">🚀 ${esc(config.nama)}</a><nav>
${Object.entries(KAT).map(([k, [i, n]]) => `<a href="/kategori/${k}">${i} ${n}</a>`).join('')}
<a href="/cek">🔎 Pesanan Saya</a><a href="/masuk">👤 Masuk</a></nav></header>
<main>${body}</main><footer>${esc(config.nama)}</footer></body></html>`;

export const cards = (items) => items.length
  ? `<div class="grid">${items.map((p) => `<a class="card ${p.type}" href="/beli/${p.type}/${esc(p.id)}">
<span class="icon">${KAT[p.type][0]}</span><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p>
<b>${rp(p.price)}</b>${p.type === 'akun' ? `<small>Stok ${p.stock}</small>` : ''}</a>`).join('')}</div>`
  : `<div class="box center"><span class="big">📦</span><h3>Belum ada produk</h3><p>Admin belum upload. Cek lagi nanti ya.</p></div>`;
