const fs = require('fs');
const path = require('path');

function readEnv(key) {
  try {
    const content = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
    for (const line of content.split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const i = t.indexOf('=');
      if (i === -1) continue;
      if (t.slice(0, i).trim() === key) {
        return t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch (_) {}
  return process.env[key];
}

function getQrisConfig() {
  return {
    qris_link: readEnv('QRIS_LINK') || '',
    qris_note: readEnv('QRIS_NOTE') || 'Scan QRIS, lalu upload bukti transfer.',
    min_deposit: Number(readEnv('MIN_DEPOSIT') || 1000),
    merchant_name: readEnv('MERCHANT_NAME') || 'Marketplace'
  };
}

module.exports = { getQrisConfig, readEnv };