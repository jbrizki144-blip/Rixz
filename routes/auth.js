const express = require('express');
const supabase = require('../supabase');
const { sendCodeEmail } = require('../mailer');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib' });
    if (password.length < 6) return res.status(400).json({ error: 'Password minimal 6 karakter' });

    const { data, error } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true
    });
    if (error) return res.status(400).json({ error: error.message });

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await supabase.from('email_codes').upsert(
      { email, code, expires_at: expiresAt.toISOString() },
      { onConflict: 'email' }
    );
    await supabase.from('profiles').upsert(
      { id: data.user.id, email, role: 'user', saldo: 0 },
      { onConflict: 'id' }
    );

    try {
      await sendCodeEmail(
        email,
        'Verifikasi Email Marketplace',
        'Terima kasih telah mendaftar. Masukkan kode berikut untuk mengaktifkan akun Anda:',
        code,
        'Kode berlaku 10 menit. Jangan bagikan kode ini kepada siapa pun.'
      );
    } catch (mailErr) {
      return res.status(500).json({
        error: 'Gagal mengirim email verifikasi. Periksa konfigurasi SMTP.',
        detail: mailErr.message
      });
    }

    res.json({ message: 'Kode verifikasi telah dikirim ke email Anda' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ error: 'Email dan kode wajib' });

    const { data } = await supabase.from('email_codes').select('*').eq('email', email).single();
    if (!data) return res.status(400).json({ error: 'Kode tidak ditemukan' });
    if (data.code !== code) return res.status(400).json({ error: 'Kode salah' });
    if (new Date(data.expires_at) < new Date()) return res.status(400).json({ error: 'Kode kedaluwarsa' });

    await supabase.from('email_codes').delete().eq('email', email);
    res.json({ message: 'Verifikasi berhasil' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib' });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: error.message });

    let { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
    if (!profile) {
      const { data: newProfile } = await supabase.from('profiles').insert({
        id: data.user.id, email: data.user.email, role: 'user', saldo: 0
      }).select().single();
      profile = newProfile;
    }

    res.json({
      access_token: data.session.access_token,
      user: {
        id: data.user.id, email: data.user.email,
        role: profile?.role || 'user', saldo: profile?.saldo || 0
      }
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;