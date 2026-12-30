const express = require('express');
const supabase = require('../supabase');
const multer = require('multer');
const fs = require('fs');
const { getQrisConfig } = require('../qris');
const { notifyAdmins } = require('../notifications');

const router = express.Router();
const upload = multer({ dest: 'uploads/' });
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

router.get('/lobby', async (req, res) => {
  try {
    const { data: products } = await supabase.from('products').select('*').eq('is_active', true)
      .order('created_at', { ascending: false });

    const [fileStocks, accStocks] = await Promise.all([
      supabase.from('file_stocks').select('product_id, is_sold'),
      supabase.from('account_stocks').select('product_id, is_sold')
    ]);

    const lobby = (products || []).map(p => {
      const availFile = (fileStocks.data || []).filter(s => s.product_id === p.id && !s.is_sold).length;
      const availAcc = (accStocks.data || []).filter(s => s.product_id === p.id && !s.is_sold).length;
      const avail = p.type === 'file' ? availFile : availAcc;
      return { id: p.id, name: p.name, description: p.description, type: p.type, price: p.price, stock: avail };
    }).filter(p => p.stock > 0);

    const { data: settings } = await supabase.from('settings').select('*');
    const maintenance = settings?.find(s => s.key === 'maintenance')?.value === 'true';
    const broadcast = settings?.find(s => s.key === 'broadcast')?.value || '';

    res.json({
      lobby,
      empty_message: lobby.length === 0 ? 'Belum ada produk tersedia. Menunggu restock dari admin.' : null,
      maintenance, broadcast
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/deposit/info', (req, res) => {
  const cfg = getQrisConfig();
  res.json({
    qris_link: cfg.qris_link, qris_note: cfg.qris_note,
    min_deposit: cfg.min_deposit, merchant_name: cfg.merchant_name
  });
});

router.post('/deposit/create', upload.single('proof'), async (req, res) => {
  try {
    const { amount } = req.body;
    const cfg = getQrisConfig();
    if (!amount || Number(amount) < cfg.min_deposit) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: `Minimal deposit Rp ${cfg.min_deposit.toLocaleString('id-ID')}` });
    }

    let proofUrl = null;
    if (req.file) {
      try {
        const buf = fs.readFileSync(req.file.path);
        const { data: up, error: upErr } = await supabase.storage
          .from('proofs').upload(`${Date.now()}-${req.file.originalname}`, buf);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('proofs').getPublicUrl(up.path);
        proofUrl = pub.publicUrl;
      } catch (e) {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(500).json({ error: 'Gagal upload bukti: ' + e.message });
      }
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    }

    const { data: deposit, error } = await supabase.from('deposits').insert({
      user_id: req.user.id, amount: Number(amount), method: 'qris',
      proof_url: proofUrl, status: 'pending'
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });

    await notifyAdmins(
      'deposit', '💰 Deposit Baru Menunggu Persetujuan',
      `User ${req.profile.email} mengajukan deposit Rp ${Number(amount).toLocaleString('id-ID')}.`,
      deposit.id
    );

    res.json({ message: 'Deposit diajukan. Menunggu persetujuan admin.', deposit_id: deposit.id, status: 'pending' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/deposit/history', async (req, res) => {
  try {
    const { data } = await supabase.from('deposits').select('*')
      .eq('user_id', req.user.id).order('created_at', { ascending: false });
    res.json({ deposits: data || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/notifications', async (req, res) => {
  try {
    const { data } = await supabase.from('user_notifications').select('*')
      .eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(50);
    res.json({ unread: (data || []).filter(n => !n.is_read).length, notifications: data || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/notifications/read', async (req, res) => {
  try {
    const { id } = req.body;
    if (id) {
      await supabase.from('user_notifications').update({ is_read: true }).eq('id', id).eq('user_id', req.user.id);
    } else {
      await supabase.from('user_notifications').update({ is_read: true }).eq('user_id', req.user.id).eq('is_read', false);
    }
    res.json({ message: 'Notifikasi ditandai dibaca' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/buy', async (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    const { data: product } = await supabase.from('products').select('*').eq('id', product_id).single();
    if (!product || !product.is_active) return res.status(404).json({ error: 'Produk tidak tersedia' });
    if (product.stock < quantity) return res.status(400).json({ error: 'Stok tidak cukup' });

    const total = product.price * quantity;
    if (req.profile.saldo < total) return res.status(400).json({ error: 'Saldo tidak cukup' });

    await supabase.from('profiles').update({ saldo: req.profile.saldo - total }).eq('id', req.user.id);

    const { data: order } = await supabase.from('orders').insert({
      user_id: req.user.id, product_id, quantity, total_price: total, status: 'paid'
    }).select().single();

    let delivery = {};
    if (product.type === 'file') {
      const { data: stocks } = await supabase.from('file_stocks').select('*')
        .eq('product_id', product_id).eq('is_sold', false).limit(quantity);
      if ((stocks || []).length < quantity) return res.status(400).json({ error: 'Stok file habis' });
      for (const s of stocks) {
        await supabase.from('file_stocks').update({ is_sold: true, sold_to: req.user.id, sold_at: new Date() }).eq('id', s.id);
      }
      delivery = { type: 'file', files: stocks.map(s => ({ name: s.file_name, url: s.file_url })) };
    } else {
      const { data: stocks } = await supabase.from('account_stocks').select('*')
        .eq('product_id', product_id).eq('is_sold', false).limit(quantity);
      if ((stocks || []).length < quantity) return res.status(400).json({ error: 'Stok akun habis' });
      for (const s of stocks) {
        await supabase.from('account_stocks').update({ is_sold: true, sold_to: req.user.id, sold_at: new Date() }).eq('id', s.id);
      }
      delivery = { type: 'account', accounts: stocks.map(s => ({ email: s.email, password: s.password, otp_code: s.otp_code || null })) };
    }

    await supabase.from('products').update({ stock: Math.max(0, product.stock - quantity) }).eq('id', product_id);
    await supabase.from('orders').update({ status: 'delivered' }).eq('id', order.id);

    res.json({ order_id: order.id, delivery });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/broadcast', async (req, res) => {
  try {
    const { data } = await supabase.from('settings').select('value').eq('key', 'broadcast').single();
    res.json({ message: data?.value || '' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;