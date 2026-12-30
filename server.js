const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const requiredFiles = [
  'supabase.js', 'mailer.js', 'qris.js', 'notifications.js',
  'routes/auth.js', 'routes/user.js', 'routes/admin.js'
];
for (const f of requiredFiles) {
  if (!fs.existsSync(path.join(__dirname, f))) {
    console.error(`❌ File tidak ditemukan: ${f}`);
    process.exit(1);
  }
}

const supabase = require(path.join(__dirname, 'supabase'));
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

async function authMiddleware(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Token diperlukan' });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) return res.status(401).json({ error: 'Token tidak valid' });

    req.user = userData.user;

    let { data: profile } = await supabase
      .from('profiles').select('*').eq('id', userData.user.id).single();

    if (!profile) {
      const { data: newProfile } = await supabase.from('profiles').insert({
        id: userData.user.id, email: userData.user.email, role: 'user', saldo: 0
      }).select().single();
      profile = newProfile;
    }

    req.profile = profile;
    next();
  } catch (e) {
    res.status(401).json({ error: e.message || 'Auth gagal' });
  }
}

async function maintenanceCheck(req, res, next) {
  const { data } = await supabase
    .from('settings').select('value').eq('key', 'maintenance').single();

  if (data?.value === 'true' && req.profile?.role !== 'admin') {
    return res.status(503).json({
      error: 'MAINTENANCE',
      title: '🔧 Server Sedang Maintenance',
      message: 'Server sedang dalam perawatan. Silakan coba lagi beberapa saat lagi.',
      cannot_enter: true
    });
  }
  next();
}

app.use('/api/auth', require(path.join(__dirname, 'routes/auth')));
app.use('/api/user', authMiddleware, maintenanceCheck, require(path.join(__dirname, 'routes/user')));
app.use('/api/admin', authMiddleware, maintenanceCheck, require(path.join(__dirname, 'routes/admin')));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Marketplace API',
    server: `${process.env.IP}:${process.env.PORT}`,
    admin_email: process.env.ADMIN_EMAIL
  });
});

app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err);
  res.status(500).json({ error: err.message || 'Terjadi kesalahan server' });
});

const PORT = Number(process.env.PORT) || 10717;
const IP = process.env.IP || '0.0.0.0';

app.listen(PORT, IP, () => {
  console.log(`🚀 Server berjalan di http://${IP}:${PORT}`);
  console.log(`📧 Gmail admin: ${process.env.ADMIN_EMAIL}`);
});