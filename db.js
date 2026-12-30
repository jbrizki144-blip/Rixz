import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import multer from 'multer';
import ws from 'ws';

for (const k of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'COOKIE_SECRET']) {
  if (!process.env[k]) throw new Error(`Isi ${k} di file .env`);
}
export const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false }, realtime: { transport: ws },
});
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
export const must = ({ data, error }) => { if (error) throw error; return data; };
export const safeName = (n) => n.replace(/[^\w.-]/g, '_').slice(-80);
