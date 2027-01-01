require("dotenv").config();

const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const helmet = require("helmet");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const db = require("./src/db.cjs");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const uploadDir = path.resolve(process.env.UPLOAD_DIR || "./uploads");
const isProduction = process.env.NODE_ENV === "production";

fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(path.resolve("./data"), { recursive: true });

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(express.json({ limit: "2mb" }));
app.use("/public", express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(uploadDir));

app.use(session({
  store: new SQLiteStore({ db: "sessions.sqlite", dir: path.resolve("./data") }),
  secret: process.env.SESSION_SECRET || "development-only-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: isProduction, maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.storeName = process.env.STORE_NAME || "XRIXZ DIGITAL";
  res.locals.qrisImageUrl = process.env.QRIS_IMAGE_URL || "";
  res.locals.money = (value) => new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(Number(value || 0));
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

function flash(req, type, message) {
  req.session.flash = { type, message };
}
function requireAuth(req, res, next) {
  if (!req.session.user) {
    flash(req, "error", "Silakan login terlebih dahulu.");
    return res.redirect("/login");
  }
  next();
}
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).render("error", { title: "Akses ditolak", message: "Halaman ini hanya untuk admin." });
  }
  next();
}
function safeNext(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 10);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`);
  }
});
const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});
const proofUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.mimetype))
});

app.get("/", (req, res) => {
  const products = db.prepare("SELECT * FROM products WHERE active = 1 ORDER BY id DESC LIMIT 12").all();
  const categories = db.prepare("SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category").all();
  res.render("home", { title: "Marketplace Produk Digital", products, categories });
});

app.get("/products", (req, res) => {
  const q = String(req.query.q || "").trim();
  const category = String(req.query.category || "").trim();
  let sql = "SELECT * FROM products WHERE active = 1";
  const args = [];
  if (q) { sql += " AND (name LIKE ? OR description LIKE ?)"; args.push(`%${q}%`, `%${q}%`); }
  if (category) { sql += " AND category = ?"; args.push(category); }
  sql += " ORDER BY id DESC";
  const products = db.prepare(sql).all(...args);
  const categories = db.prepare("SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category").all();
  res.render("products", { title: "Semua Produk", products, categories, q, category });
});

app.get("/products/:id", (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ? AND active = 1").get(req.params.id);
  if (!product) return res.status(404).render("error", { title: "Produk tidak ditemukan", message: "Produk yang kamu cari tidak tersedia." });
  res.render("product", { title: product.name, product });
});

app.get("/register", (req, res) => res.render("auth", { title: "Daftar", mode: "register" }));
app.post("/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    flash(req, "error", "Isi nama dan email dengan benar. Password minimal 8 karakter.");
    return res.redirect("/register");
  }
  if (db.prepare("SELECT id FROM users WHERE email = ?").get(email)) {
    flash(req, "error", "Email sudah terdaftar.");
    return res.redirect("/register");
  }
  const hash = await bcrypt.hash(password, 12);
  const result = db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'user')").run(name, email, hash);
  req.session.user = { id: Number(result.lastInsertRowid), name, email, role: "user" };
  flash(req, "success", "Akun berhasil dibuat. Selamat datang!");
  res.redirect("/");
});

app.get("/login", (req, res) => res.render("auth", { title: "Login", mode: "login" }));
app.post("/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    flash(req, "error", "Email atau password salah.");
    return res.redirect("/login");
  }
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  flash(req, "success", "Berhasil login.");
  res.redirect(user.role === "admin" ? "/admin" : "/");
});
app.post("/logout", requireAuth, (req, res) => req.session.destroy(() => res.redirect("/")));

app.post("/cart/add/:id", requireAuth, (req, res) => {
  const product = db.prepare("SELECT id FROM products WHERE id = ? AND active = 1").get(req.params.id);
  if (!product) { flash(req, "error", "Produk tidak ditemukan."); return res.redirect("/products"); }
  req.session.cart = req.session.cart || {};
  req.session.cart[product.id] = Math.min(20, (req.session.cart[product.id] || 0) + 1);
  flash(req, "success", "Produk ditambahkan ke keranjang.");
  res.redirect("/cart");
});
app.get("/cart", requireAuth, (req, res) => {
  const cart = req.session.cart || {};
  const ids = Object.keys(cart).map(Number).filter(Number.isFinite);
  const products = ids.length ? db.prepare(`SELECT * FROM products WHERE id IN (${ids.map(() => "?").join(",")}) AND active = 1`).all(...ids) : [];
  const items = products.map(p => ({ ...p, quantity: cart[p.id] || 1 }));
  const total = items.reduce((sum, p) => sum + p.price * p.quantity, 0);
  res.render("cart", { title: "Keranjang", items, total });
});
app.post("/cart/update", requireAuth, (req, res) => {
  const cart = req.session.cart || {};
  for (const [id, quantity] of Object.entries(req.body.quantity || {})) {
    const n = Math.max(0, Math.min(20, Number.parseInt(quantity, 10) || 0));
    if (n === 0) delete cart[id]; else cart[id] = n;
  }
  req.session.cart = cart;
  res.redirect("/cart");
});

app.post("/checkout", requireAuth, (req, res) => {
  const cart = req.session.cart || {};
  const ids = Object.keys(cart).map(Number).filter(Number.isFinite);
  if (!ids.length) { flash(req, "error", "Keranjang masih kosong."); return res.redirect("/cart"); }
  const products = db.prepare(`SELECT * FROM products WHERE active = 1 AND id IN (${ids.map(() => "?").join(",")})`).all(...ids);
  if (!products.length) { flash(req, "error", "Produk tidak tersedia."); return res.redirect("/cart"); }
  const createOrder = db.transaction(() => {
    const total = products.reduce((sum, p) => sum + p.price * (cart[p.id] || 1), 0);
    const order = db.prepare("INSERT INTO orders (user_id,total,status) VALUES (?,?, 'pending')").run(req.session.user.id, total);
    const insertItem = db.prepare("INSERT INTO order_items (order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?)");
    for (const p of products) insertItem.run(order.lastInsertRowid, p.id, p.name, p.price, cart[p.id] || 1);
    return Number(order.lastInsertRowid);
  });
  const orderId = createOrder();
  req.session.cart = {};
  res.redirect(`/orders/${orderId}/payment`);
});

app.get("/orders", requireAuth, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC").all(req.session.user.id);
  res.render("orders", { title: "Pesanan Saya", orders });
});
app.get("/orders/:id/payment", requireAuth, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(req.params.id, req.session.user.id);
  if (!order) return res.status(404).render("error", { title: "Pesanan tidak ditemukan", message: "Pesanan tidak ditemukan." });
  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
  res.render("payment", { title: "Pembayaran", order, items });
});
app.post("/orders/:id/proof", requireAuth, (req, res, next) => {
  proofUpload.single("proof")(req, res, err => {
    if (err) { flash(req, "error", "Upload gagal. Gunakan JPG, PNG, WEBP atau PDF maksimal 5 MB."); return res.redirect(`/orders/${req.params.id}/payment`); }
    next();
  });
}, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ? AND status = 'pending'").get(req.params.id, req.session.user.id);
  if (!order) return res.status(404).render("error", { title: "Pesanan tidak ditemukan", message: "Pesanan tidak ditemukan atau sudah diproses." });
  if (!req.file) { flash(req, "error", "Pilih bukti pembayaran terlebih dahulu."); return res.redirect(`/orders/${order.id}/payment`); }
  db.prepare("UPDATE orders SET proof_file = ?, status = 'review' WHERE id = ?").run(req.file.filename, order.id);
  flash(req, "success", "Bukti pembayaran terkirim dan menunggu verifikasi admin.");
  res.redirect("/orders");
});

app.get("/downloads/:orderId/:productId", requireAuth, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ? AND status = 'paid'").get(req.params.orderId, req.session.user.id);
  if (!order) return res.status(403).render("error", { title: "Download belum tersedia", message: "Pesanan harus berstatus lunas terlebih dahulu." });
  const item = db.prepare("SELECT product_id FROM order_items WHERE order_id = ? AND product_id = ?").get(order.id, req.params.productId);
  const product = item && db.prepare("SELECT * FROM products WHERE id = ?").get(item.product_id);
  if (!product || !product.file_name) return res.status(404).render("error", { title: "File tidak tersedia", message: "File produk belum diunggah." });
  const filePath = path.join(uploadDir, path.basename(product.file_name));
  if (!fs.existsSync(filePath)) return res.status(404).render("error", { title: "File tidak tersedia", message: "File produk tidak ditemukan di server." });
  res.download(filePath, path.basename(filePath));
});

app.get("/admin", requireAdmin, (req, res) => {
  const stats = {
    products: db.prepare("SELECT COUNT(*) n FROM products").get().n,
    users: db.prepare("SELECT COUNT(*) n FROM users WHERE role='user'").get().n,
    orders: db.prepare("SELECT COUNT(*) n FROM orders").get().n,
    pending: db.prepare("SELECT COUNT(*) n FROM orders WHERE status IN ('pending','review')").get().n
  };
  const orders = db.prepare("SELECT orders.*, users.name AS customer FROM orders JOIN users ON users.id=orders.user_id ORDER BY orders.id DESC LIMIT 10").all();
  res.render("admin", { title: "Admin Dashboard", stats, orders });
});
app.get("/admin/products", requireAdmin, (req, res) => {
  const products = db.prepare("SELECT * FROM products ORDER BY id DESC").all();
  res.render("admin-products", { title: "Kelola Produk", products });
});
app.get("/admin/products/new", requireAdmin, (req, res) => res.render("admin-product-form", { title: "Tambah Produk", product: null }));
app.post("/admin/products", requireAdmin, (req, res, next) => {
  imageUpload.single("image")(req, res, err => {
    if (err) { flash(req, "error", "Gambar harus JPG, PNG, atau WEBP maksimal 5 MB."); return res.redirect("/admin/products/new"); }
    next();
  });
}, (req, res) => {
  const { name, category, description } = req.body;
  const price = Number(req.body.price);
  if (!name || !category || !description || !Number.isFinite(price) || price < 0) {
    flash(req, "error", "Lengkapi data produk dengan benar."); return res.redirect("/admin/products/new");
  }
  db.prepare("INSERT INTO products (name,category,description,price,image_file,file_name,active) VALUES (?,?,?,?,?,?,1)")
    .run(name.trim(), category.trim(), description.trim(), Math.round(price), req.file?.filename || null, req.body.file_name?.trim() || null);
  flash(req, "success", "Produk berhasil ditambahkan.");
  res.redirect("/admin/products");
});
app.post("/admin/products/:id/update", requireAdmin, (req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!p) return res.redirect("/admin/products");
  const price = Number(req.body.price);
  db.prepare("UPDATE products SET name=?,category=?,description=?,price=?,active=? WHERE id=?")
    .run(String(req.body.name || p.name).trim(), String(req.body.category || p.category).trim(),
      String(req.body.description || p.description).trim(), Number.isFinite(price) && price >= 0 ? Math.round(price) : p.price,
      req.body.active === "1" ? 1 : 0, p.id);
  flash(req, "success", "Produk diperbarui.");
  res.redirect("/admin/products");
});
app.post("/admin/products/:id/delete", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  flash(req, "success", "Produk dihapus.");
  res.redirect("/admin/products");
});
app.get("/admin/orders", requireAdmin, (req, res) => {
  const orders = db.prepare("SELECT orders.*, users.name AS customer, users.email FROM orders JOIN users ON users.id=orders.user_id ORDER BY orders.id DESC").all();
  res.render("admin-orders", { title: "Kelola Pesanan", orders });
});
app.post("/admin/orders/:id/status", requireAdmin, (req, res) => {
  const status = String(req.body.status || "");
  if (!["pending", "review", "paid", "rejected"].includes(status)) return res.redirect("/admin/orders");
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
  flash(req, "success", "Status pesanan diperbarui.");
  res.redirect("/admin/orders");
});
app.get("/admin/users", requireAdmin, (req, res) => {
  const users = db.prepare("SELECT id,name,email,role,created_at FROM users ORDER BY id DESC").all();
  res.render("admin-users", { title: "Pengguna", users });
});

app.use((req, res) => res.status(404).render("error", { title: "Halaman tidak ditemukan", message: "Halaman yang kamu cari tidak tersedia." }));
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).render("error", { title: "Terjadi kesalahan", message: "Server mengalami kendala. Coba lagi beberapa saat." });
});

const adminEmail = String(process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
if (!db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail)) {
  const hash = bcrypt.hashSync(adminPassword, 12);
  db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')")
    .run(process.env.ADMIN_NAME || "Administrator", adminEmail, hash);
}
if (db.prepare("SELECT COUNT(*) n FROM products").get().n === 0) {
  const insert = db.prepare("INSERT INTO products (name,category,description,price,active) VALUES (?,?,?,?,1)");
  insert.run("Starter Website Portfolio", "Template", "Template portfolio modern yang mudah dikustomisasi. File produk dapat ditambahkan dari database.", 49000);
  insert.run("Bot Telegram Starter", "Source Code", "Starter project bot Telegram Node.js untuk belajar dan dikembangkan.", 75000);
  insert.run("UI Dashboard Kit", "Template", "Paket komponen dashboard dengan tampilan modern dan responsif.", 39000);
}

app.listen(PORT, () => console.log(`XRIXZ DIGITAL running at http://localhost:${PORT}`));
