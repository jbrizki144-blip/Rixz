const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const db = new Database('nokos.db');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE,
  email TEXT,
  password TEXT,
  role TEXT DEFAULT 'user',
  saldo INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS mutations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER, type TEXT, amount INTEGER,
  note TEXT, by_admin TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS broadcasts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT, message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS redeem_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE, amount INTEGER,
  used_by INTEGER, used_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

const adminUser = process.env.ADMIN_USER || 'admin';
const adminPass = process.env.ADMIN_PASS || 'admin123';
if (!db.prepare('SELECT 1 FROM users WHERE username=?').get(adminUser)) {
  db.prepare('INSERT INTO users (username,email,password,role,saldo) VALUES (?,?,?,?,?)')
    .run(adminUser, process.env.ADMIN_EMAIL || 'admin@local',
         bcrypt.hashSync(adminPass, 10), 'admin', 0);
  console.log(`[seed] admin: ${adminUser} / ${adminPass}`);
}
const ins = db.prepare('INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)');
ins.run('maintenance', '0');
ins.run('site_name', 'JASAOTP');

module.exports = db;
