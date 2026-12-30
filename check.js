const fs = require('fs');
const path = require('path');

const files = [
  'index.js', 'server.js', 'supabase.js', 'mailer.js', 'qris.js',
  'notifications.js', 'routes/auth.js', 'routes/user.js', 'routes/admin.js', '.env'
];

let ok = true;
for (const f of files) {
  const full = path.join(__dirname, f);
  if (!fs.existsSync(full)) {
    console.log(`❌ HILANG: ${f}`);
    ok = false;
  } else {
    const size = fs.statSync(full).size;
    if (size === 0) {
      console.log(`⚠️ KOSONG: ${f} (0 bytes)`);
      ok = false;
    } else {
      console.log(`✅ ADA: ${f} (${size} bytes)`);
    }
  }
}

if (!ok) {
  console.log('\n⚠️ Ada file hilang/kosong. Salin ulang file tersebut.');
  process.exit(1);
}
console.log('\n✅ Semua file ada. Jalankan: npm install && npm start');