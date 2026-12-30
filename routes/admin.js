const express = require('express');
const supabase = require('../supabase');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { sendCodeEmail, sendFileEmail, sendCombinedEmail, reloadTransporter } = require('../mailer');
const { getQrisConfig } = require('../qris');
const { notifyAdmins, notifyAllUsers } = require('../notifications');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

router.use((req, res, next) => {
  if (req.profile?.role !== 'admin') return res.status(403).json({ error: 'Akses admin diperlukan' });
  next();
});

router.get('/page/dashboard', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [users, orders, products, saldoRows, fileRows, accRows, deposits, unread] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true }).gte('created_at', today),
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('saldo'),
      supabase.from('file_stocks').select('*', { count: 'exact', head: true }).eq('is_sold', false),
      supabase.from('account_stocks').select('*', { count: 'exact', head: true }).eq('is_sold', false),
      supabase.from('deposits').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('admin_notifications').select('*', { count: 'exact', head: true }).eq('is_read', false)
    ]);
    const totalSaldo = (saldoRows.data || []).reduce((a, b) => a + (b.saldo || 0), 0);
    res.json({
      page: 'dashboard',
      data: {
        total_users: users.count || 0, orders_today: orders.count || 0,
        total_products: products.count || 0, total_saldo_beredar: totalSaldo,
        stok_file_tersedia: fileRows.count || 0, stok_akun_tersedia: accRows.count || 0,
        pending_deposits: deposits.count || 0, unread_notifications: unread.count || 0,
        admin_email: process.env.ADMIN_EMAIL, server: `${process.env.IP}:${process.env.PORT}`
      }
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/page/users', async (req, res) => {
  try {
    const { data } = await supabase.from('profiles')
      .select('id, email, role, saldo, created_at').order('created_at', { ascending: false });
    res.json({ page: 'users', data: data || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/page/products', async (req, res) => {
  try {
    const [products, fileStocks, accStocks] = await Promise.all([
      supabase.from('products').select('*'),
      supabase.from('file_stocks').select('product_id, is_sold'),
      supabase.from('account_stocks').select('product_id, is_sold')
    ]);
    const result = (products.data || []).map(p => ({
      ...p,
      available_file: (fileStocks.data || []).filter(s => s.product_id === p.id && !s.is_sold).length,
      available_account: (accStocks.data || []).filter(s => s.product_id === p.id && !s.is_sold).length
    }));
    res.json({ page: 'products', data: result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/products/create', async (req, res) => {
  try {
    const { name, description, type, price } = req.body;
    if (!name || !type || !price) return res.status(400).json({ error: 'name, type, price wajib' });
    const { data, error } = await supabase.from('products').insert({
      name, description: description || '', type, price: Number(price), stock: 0, is_active: true
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ message: 'Produk dibuat', product: data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/page/orders', async (req, res) => {
  try {
    const { data } = await supabase.from('orders')
      .select('*, profiles(email), products(name)')
      .order('created_at', { ascending: false }).limit(100);
    res.json({ page: 'orders', data: data || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/page/settings', async (req, res) => {
  try {
    const { data } = await supabase.from('settings').select('*');
    const cfg = getQrisConfig();
    res.json({
      page: 'settings',
      data: {
        maintenance: data?.find(s => s.key === 'maintenance')?.value === 'true',
        broadcast: data?.find(s => s.key === 'broadcast')?.value || '',
        qris_link: cfg.qris_link, qris_note: cfg.qris_note,
        min_deposit: cfg.min_deposit, merchant_name: cfg.merchant_name,
        admin_email: process.env.ADMIN_EMAIL, server: `${process.env.IP}:${process.env.PORT}`
      }
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/settings/qris', async (req, res) => {
  try {
    const { qris_link, qris_note, min_deposit, merchant_name } = req.body;
    const envPath = path.join(__dirname, '..', '.env');
    let content = fs.readFileSync(envPath, 'utf8');
    function setKey(text, key, val) {
      const re = new RegExp(`^${key}=.*$`, 'm');
      if (re.test(text)) return text.replace(re, `${key}=${val}`);
      return text + `\n${key}=${val}`;
    }
    if (qris_link !== undefined) content = setKey(content, 'QRIS_LINK', qris_link);
    if (qris_note !== undefined) content = setKey(content, 'QRIS_NOTE', qris_note);
    if (min_deposit !== undefined) content = setKey(content, 'MIN_DEPOSIT', min_deposit);
    if (merchant_name !== undefined) content = setKey(content, 'MERCHANT_NAME', merchant_name);
    fs.writeFileSync(envPath, content);
    require('dotenv').config({ override: true });
    res.json({ message: 'QRIS settings diupdate', qris_link });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/deposits/pending', async (req, res) => {
  try {
    const { data, error } = await supabase.from('deposits')
      .select('*, profiles(email)').eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    res.json({
      total: (data || []).length,
      deposits: (data || []).map(d => ({
        id: d.id, user_id: d.user_id, user_email: d.profiles?.email,
        amount: d.amount, method: d.method, proof_url: d.proof_url,
        status: d.status, created_at: d.created_at
      }))
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deposits/approve', async (req, res) => {
  try {
    const { deposit_id, admin_note } = req.body;
    if (!deposit_id) return res.status(400).json({ error: 'deposit_id wajib' });

    const { data: dep } = await supabase.from('deposits').select('*').eq('id', deposit_id).single();
    if (!dep) return res.status(404).json({ error: 'Deposit tidak ditemukan' });
    if (dep.status !== 'pending') return res.status(400).json({ error: `Sudah diproses (${dep.status})` });

    const { data: profile } = await supabase.from('profiles').select('saldo, email').eq('id', dep.user_id).single();
    if (!profile) return res.status(404).json({ error: 'User tidak ditemukan' });

    const newSaldo = (profile.saldo || 0) + dep.amount;
    await supabase.from('profiles').update({ saldo: newSaldo }).eq('id', dep.user_id);
    await supabase.from('deposits').update({
      status: 'approved', admin_note: admin_note || null,
      processed_at: new Date().toISOString(), processed_by: req.user.id
    }).eq('id', deposit_id);

    await supabase.from('user_notifications').insert({
      user_id: dep.user_id, type: 'deposit', title: '✅ Deposit Disetujui',
      message: `Deposit Rp ${dep.amount.toLocaleString('id-ID')} telah disetujui. Saldo Anda sekarang Rp ${newSaldo.toLocaleString('id-ID')}.`,
      is_read: false
    });
    await supabase.from('admin_notifications').update({ is_read: true }).eq('type', 'deposit').eq('ref_id', deposit_id);

    res.json({ message: 'Deposit disetujui, saldo user ditambah', deposit_id, user_id: dep.user_id, amount: dep.amount, new_saldo: newSaldo });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deposits/reject', async (req, res) => {
  try {
    const { deposit_id, admin_note } = req.body;
    if (!deposit_id) return res.status(400).json({ error: 'deposit_id wajib' });

    const { data: dep } = await supabase.from('deposits').select('*').eq('id', deposit_id).single();
    if (!dep) return res.status(404).json({ error: 'Deposit tidak ditemukan' });
    if (dep.status !== 'pending') return res.status(400).json({ error: `Sudah diproses (${dep.status})` });

    const reason = admin_note || 'Bukti transfer tidak valid';
    await supabase.from('deposits').update({
      status: 'rejected', admin_note: reason,
      processed_at: new Date().toISOString(), processed_by: req.user.id
    }).eq('id', deposit_id);

    await supabase.from('user_notifications').insert({
      user_id: dep.user_id, type: 'deposit', title: '❌ Deposit Ditolak',
      message: `Deposit Rp ${dep.amount.toLocaleString('id-ID')} ditolak. Alasan: ${reason}`,
      is_read: false
    });
    await supabase.from('admin_notifications').update({ is_read: true }).eq('type', 'deposit').eq('ref_id', deposit_id);

    res.json({ message: 'Deposit ditolak', deposit_id, reason });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/notifications', async (req, res) => {
  try {
    const { data } = await supabase.from('admin_notifications').select('*')
      .order('created_at', { ascending: false }).limit(100);
    res.json({ unread: (data || []).filter(n => !n.is_read).length, notifications: data || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/notifications/read', async (req, res) => {
  try {
    const { id } = req.body;
    if (id) await supabase.from('admin_notifications').update({ is_read: true }).eq('id', id);
    else await supabase.from('admin_notifications').update({ is_read: true }).eq('is_read', false);
    res.json({ message: 'Notifikasi ditandai dibaca' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/page/send-code', async (req, res) => {
  try {
    const { user_id, subject, intro, code, footer } = req.body;
    if (!user_id || !code) return res.status(400).json({ error: 'user_id dan code wajib' });
    const { data: profile } = await supabase.from('profiles').select('email').eq('id', user_id).single();
    if (!profile) return res.status(404).json({ error: 'User tidak ditemukan' });
    await sendCodeEmail(profile.email, subject || 'Kode dari Admin Marketplace',
      intro || 'Berikut kode yang Anda butuhkan:', code, footer || '');
    res.json({ message: 'Kode berhasil dikirim', sent_to: profile.email, code });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/page/send-code-auto', async (req, res) => {
  try {
    const { user_id, subject, intro, footer } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id wajib' });
    const { data: profile } = await supabase.from('profiles').select('email').eq('id', user_id).single();
    if (!profile) return res.status(404).json({ error: 'User tidak ditemukan' });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await supabase.from('email_codes').upsert(
      { email: profile.email, code, expires_at: expiresAt.toISOString() }, { onConflict: 'email' });
    await sendCodeEmail(profile.email, subject || 'Kode Verifikasi Anda',
      intro || 'Masukkan kode berikut untuk melanjutkan:', code, footer || 'Kode berlaku 10 menit.');
    res.json({ message: 'Kode otomatis dikirim', sent_to: profile.email, code });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/page/send-file', upload.single('file'), async (req, res) => {
  const { user_id, subject, intro, footer } = req.body;
  if (!req.file || !user_id) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'File dan user_id wajib' });
  }
  const { data: profile } = await supabase.from('profiles').select('email').eq('id', user_id).single();
  if (!profile) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: 'User tidak ditemukan' }); }
  try {
    await sendFileEmail(profile.email, subject || 'File dari Admin Marketplace',
      intro || 'Berikut file yang Anda minta:', req.file.path, req.file.originalname, footer || '');
    fs.unlinkSync(req.file.path);
    res.json({ message: 'File dikirim', sent_to: profile.email, filename: req.file.originalname });
  } catch (err) {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: err.message });
  }
});

router.post('/page/send-combined', upload.single('file'), async (req, res) => {
  const { user_id, subject, intro, code, footer } = req.body;
  if (!user_id || (!code && !req.file)) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'user_id dan (code/file) wajib' });
  }
  const { data: profile } = await supabase.from('profiles').select('email').eq('id', user_id).single();
  if (!profile) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(404).json({ error: 'User tidak ditemukan' });
  }
  try {
    await sendCombinedEmail(profile.email, subject || 'Pesan dari Admin Marketplace',
      intro || 'Berikut data yang Anda butuhkan:', code || null,
      req.file ? req.file.path : null, req.file ? req.file.originalname : null, footer || '');
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.json({ message: 'Email dikirim', sent_to: profile.email, code: code || null, filename: req.file ? req.file.originalname : null });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: err.message });
  }
});

router.post('/restock/file', upload.single('file'), async (req, res) => {
  try {
    const { product_id } = req.body;
    if (!req.file || !product_id) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'File dan product_id wajib' });
    }
    const buf = fs.readFileSync(req.file.path);
    const { data: up, error: upErr } = await supabase.storage
      .from('products').upload(`${Date.now()}-${req.file.originalname}`, buf);
    if (upErr) { fs.unlinkSync(req.file.path); return res.status(500).json({ error: upErr.message }); }
    const { data: pub } = supabase.storage.from('products').getPublicUrl(up.path);
    await supabase.from('file_stocks').insert({ product_id, file_url: pub.publicUrl, file_name: req.file.originalname });
    await supabase.rpc('increment_stock', { p_id: product_id });
    fs.unlinkSync(req.file.path);

    const { data: product } = await supabase.from('products').select('name').eq('id', product_id).single();
    await notifyAllUsers('restock', '📦 Restok Produk Baru!',
      `Produk "${product?.name || 'Produk'}" telah tersedia kembali. Segera cek lobby!`);
    await notifyAdmins('restock', '📦 Restok Berhasil', `Restok file produk "${product?.name || 'Produk'}" berhasil.`);

    res.json({ message: 'Restok file berhasil', file_url: pub.publicUrl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/restock/account', async (req, res) => {
  try {
    const { product_id, email, password, otp_code } = req.body;
    if (!product_id || !email || !password) return res.status(400).json({ error: 'product_id, email, password wajib' });
    await supabase.from('account_stocks').insert({ product_id, email, password, otp_code: otp_code || null });
    await supabase.rpc('increment_stock', { p_id: product_id });

    const { data: product } = await supabase.from('products').select('name').eq('id', product_id).single();
    await notifyAllUsers('restock', '📦 Restok Produk Baru!',
      `Produk "${product?.name || 'Produk'}" telah tersedia kembali. Segera cek lobby!`);
    await notifyAdmins('restock', '📦 Restok Berhasil', `Restok akun produk "${product?.name || 'Produk'}" berhasil.`);

    res.json({ message: 'Restok akun berhasil' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/saldo/add', async (req, res) => {
  try {
    const { user_id, amount } = req.body;
    if (!user_id || !amount) return res.status(400).json({ error: 'user_id dan amount wajib' });
    const { data: profile } = await supabase.from('profiles').select('saldo').eq('id', user_id).single();
    if (!profile) return res.status(404).json({ error: 'User tidak ditemukan' });
    const newSaldo = (profile.saldo || 0) + Number(amount);
    await supabase.from('profiles').update({ saldo: newSaldo }).eq('id', user_id);
    res.json({ message: 'Saldo ditambahkan', new_saldo: newSaldo });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/maintenance', async (req, res) => {
  try {
    const { enabled } = req.body;
    await supabase.from('settings').upsert({ key: 'maintenance', value: String(!!enabled) });
    res.json({ maintenance: !!enabled, message: !!enabled ? 'Server masuk mode maintenance' : 'Server kembali normal' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/broadcast', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'message wajib' });
    await supabase.from('settings').upsert({ key: 'broadcast', value: message });
    await notifyAllUsers('broadcast', '📢 Pengumuman', message);
    res.json({ message: 'Broadcast tersimpan & dikirim' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/reload-mailer', (req, res) => {
  try {
    const info = reloadTransporter();
    res.json({ message: 'Mailer di-reload', ...info });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;