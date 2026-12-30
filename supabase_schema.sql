-- ============================================================
-- Marketplace API — Schema Supabase (RLS Aman / Service Role Only)
-- Jalankan SEKALI di Supabase SQL Editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'user',
  saldo BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('file','account')),
  price BIGINT NOT NULL,
  stock INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS file_stocks (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT REFERENCES products(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  file_name TEXT,
  is_sold BOOLEAN DEFAULT FALSE,
  sold_to UUID REFERENCES profiles(id),
  sold_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS account_stocks (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT REFERENCES products(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  password TEXT NOT NULL,
  otp_code TEXT,
  is_sold BOOLEAN DEFAULT FALSE,
  sold_to UUID REFERENCES profiles(id),
  sold_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  product_id BIGINT REFERENCES products(id),
  quantity INTEGER DEFAULT 1,
  total_price BIGINT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deposits (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  method TEXT DEFAULT 'qris',
  proof_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  processed_by UUID REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS admin_notifications (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  ref_id BIGINT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_codes (
  email TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE OR REPLACE FUNCTION increment_stock(p_id BIGINT)
RETURNS VOID AS $$
  UPDATE products SET stock = stock + 1 WHERE id = p_id;
$$ LANGUAGE sql;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_all_profiles" ON profiles;
DROP POLICY IF EXISTS "service_all_products" ON products;
DROP POLICY IF EXISTS "service_all_file_stocks" ON file_stocks;
DROP POLICY IF EXISTS "service_all_account_stocks" ON account_stocks;
DROP POLICY IF EXISTS "service_all_orders" ON orders;
DROP POLICY IF EXISTS "service_all_deposits" ON deposits;
DROP POLICY IF EXISTS "service_all_admin_notif" ON admin_notifications;
DROP POLICY IF EXISTS "service_all_user_notif" ON user_notifications;
DROP POLICY IF EXISTS "service_all_email_codes" ON email_codes;
DROP POLICY IF EXISTS "service_all_settings" ON settings;

CREATE POLICY "backend_only_profiles" ON profiles FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_products" ON products FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_file_stocks" ON file_stocks FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_account_stocks" ON account_stocks FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_orders" ON orders FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_deposits" ON deposits FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_admin_notif" ON admin_notifications FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_user_notif" ON user_notifications FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_email_codes" ON email_codes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "backend_only_settings" ON settings FOR ALL TO service_role USING (true) WITH CHECK (true);

INSERT INTO settings (key, value) VALUES
  ('maintenance', 'false'),
  ('broadcast', '')
ON CONFLICT (key) DO NOTHING;