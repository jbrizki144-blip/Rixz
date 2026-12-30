const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

let transporter = null;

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

function buildTransporter() {
  const user = readEnv('ADMIN_EMAIL');
  const pass = readEnv('ADMIN_APP_PASSWORD');
  if (!user || !pass) throw new Error('ADMIN_EMAIL dan ADMIN_APP_PASSWORD wajib di .env');
  return nodemailer.createTransport({
    host: readEnv('SMTP_HOST') || 'smtp.gmail.com',
    port: Number(readEnv('SMTP_PORT') || 465),
    secure: (readEnv('SMTP_SECURE') || 'true') === 'true',
    auth: { user, pass }
  });
}

function getTransporter() {
  if (!transporter) transporter = buildTransporter();
  return transporter;
}

function reloadTransporter() {
  transporter = buildTransporter();
  return { admin_email: readEnv('ADMIN_EMAIL'), smtp_host: readEnv('SMTP_HOST') };
}

function fromAddress() {
  return `${readEnv('ADMIN_NAME') || 'Admin'} <${readEnv('ADMIN_EMAIL')}>`;
}

async function sendCodeEmail(to, subject, intro, code, footer = '') {
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden;">
    <div style="background:#1a1a2e;color:#fff;padding:20px;text-align:center;"><h2 style="margin:0;">${subject}</h2></div>
    <div style="padding:24px;color:#333;line-height:1.6;">
      <p style="margin-top:0;">${intro}</p>
      <div style="margin:24px 0;text-align:center;"><span style="display:inline-block;font-size:34px;font-weight:bold;letter-spacing:10px;color:#1a1a2e;background:#f4f4f8;padding:18px 34px;border-radius:8px;border:2px dashed #bbb;">${code}</span></div>
      ${footer ? `<p style="font-size:13px;color:#888;">${footer}</p>` : ''}
    </div></div>`;
  return getTransporter().sendMail({
    from: fromAddress(), to, subject,
    text: `${intro}\n\nKODE: ${code}\n\n${footer}`, html
  });
}

async function sendFileEmail(to, subject, intro, filePath, fileName, footer = '') {
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden;">
    <div style="background:#1a1a2e;color:#fff;padding:20px;text-align:center;"><h2 style="margin:0;">${subject}</h2></div>
    <div style="padding:24px;color:#333;line-height:1.6;">
      <p style="margin-top:0;">${intro}</p>
      <div style="margin:20px 0;padding:14px 18px;background:#f4f4f8;border-left:4px solid #1a1a2e;border-radius:6px;">
        <p style="margin:0;font-size:14px;color:#555;">File terlampir:</p>
        <p style="margin:4px 0 0;font-size:15px;font-weight:bold;color:#1a1a2e;">${fileName}</p>
      </div>
      ${footer ? `<p style="font-size:13px;color:#888;">${footer}</p>` : ''}
    </div></div>`;
  return getTransporter().sendMail({
    from: fromAddress(), to, subject,
    text: `${intro}\n\nFile terlampir: ${fileName}\n\n${footer}`, html,
    attachments: [{ filename: fileName, path: filePath }]
  });
}

async function sendCombinedEmail(to, subject, intro, code, filePath, fileName, footer = '') {
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden;">
    <div style="background:#1a1a2e;color:#fff;padding:20px;text-align:center;"><h2 style="margin:0;">${subject}</h2></div>
    <div style="padding:24px;color:#333;line-height:1.6;">
      <p style="margin-top:0;">${intro}</p>
      ${code ? `<div style="margin:24px 0;text-align:center;"><span style="display:inline-block;font-size:34px;font-weight:bold;letter-spacing:10px;color:#1a1a2e;background:#f4f4f8;padding:18px 34px;border-radius:8px;border:2px dashed #bbb;">${code}</span></div>` : ''}
      ${filePath ? `<div style="margin:20px 0;padding:14px 18px;background:#f4f4f8;border-left:4px solid #1a1a2e;border-radius:6px;"><p style="margin:0;font-size:14px;color:#555;">File terlampir:</p><p style="margin:4px 0 0;font-size:15px;font-weight:bold;color:#1a1a2e;">${fileName}</p></div>` : ''}
      ${footer ? `<p style="font-size:13px;color:#888;">${footer}</p>` : ''}
    </div></div>`;
  const mail = {
    from: fromAddress(), to, subject,
    text: `${intro}\n\n${code ? `KODE: ${code}\n\n` : ''}${filePath ? `File terlampir: ${fileName}\n\n` : ''}${footer}`,
    html
  };
  if (filePath) mail.attachments = [{ filename: fileName, path: filePath }];
  return getTransporter().sendMail(mail);
}

module.exports = { sendCodeEmail, sendFileEmail, sendCombinedEmail, reloadTransporter, getTransporter, readEnv };